import { test } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { text } from 'node:stream/consumers'
import { setTimeout } from 'node:timers/promises'
import { listen } from 'octoris'
import { makeApp } from '../app.js'
import { openDatabase } from '../database.js'
import { toLines } from '../exports/csv.js'
import { fakeRequests } from '../logs/fake.js'
import { addRequests } from '../requests/requests.js'

const requests = [...fakeRequests(12_000)]

function openFilled () {
  const db = openDatabase(':memory:')

  addRequests(db, requests)

  return db
}

async function download (app, version, query = {}) {
  const { status, headers, body } = await app({ method: 'GET', path: `/exports/${version}`, query })

  return { status, headers, file: typeof body === 'string' ? body : await text(body) }
}

test('every export gives the same file', async () => {
  const app = makeApp(openFilled())

  for (const query of [{}, { status: '4xx' }, { path: '/search', from: '2026-01-01T01:00' }, { path: 'nothing has this' }]) {
    const memory = await download(app, 'memory', query)
    const stream = await download(app, 'stream', query)

    assert.equal(memory.status, 200)
    assert.match(memory.headers['content-type'], /text\/csv/)
    assert.deepEqual(stream, memory, JSON.stringify(query))
    assert.deepEqual(await download(app, 'kyanite', query), memory, JSON.stringify(query))
  }
})

test('an export has every request that matches, from new to old', async () => {
  const { file } = await download(makeApp(openFilled()), 'stream', { status: '500' })
  const expected = requests.filter(({ status }) => status === 500).reverse()

  assert.equal(file, 'at,address,method,path,status,bytes,referrer,agent\n' + toLines(expected))
})

test('the page links to an export with the same filters', async () => {
  const app = makeApp(openFilled())
  const { body } = await app({ method: 'GET', path: '/', query: { status: '4xx', path: '/a&b"', before: '' } })
  const found = await app({ method: 'GET', path: '/', query: { status: '4xx', path: '/', before: '9999999999999-1' } })

  assert.doesNotMatch(body, /Download/)
  assert.match(found.body, /href="\/exports\/stream\?status=4xx&amp;path=%2F">Download/)
})

test('an export refuses a wrong filter', async () => {
  const { status, file } = await download(makeApp(openFilled()), 'stream', { status: 'abc' })

  assert.equal(status, 400)
  assert.match(file, /404 or 4xx/)
})

test('toLines() writes text that would break the file or a spreadsheet in a safe way', () => {
  const request = { at: 0, address: '192.0.2.1', method: 'GET', path: '/a,b', status: 200, bytes: 5, referrer: '-', agent: 'say "hi"' }

  assert.equal(toLines([request]), '1970-01-01T00:00:00.000Z,192.0.2.1,GET,"/a,b",200,5,-,"say ""hi"""\n')

  for (const agent of ['=1+1', '+1', '-1', '@SUM(A1)', '\t=1']) {
    assert.ok(toLines([{ ...request, agent }]).includes(`,'${agent}`), agent)
  }
})

for (const version of ['stream', 'kyanite']) {
  test(`the ${version} export stops reading when the user leaves`, async t => {
    const db = openDatabase(':memory:')
    let reads = 0

    // Counts how many groups are read, there are 100 of them in here
    const counting = {
      prepare (sql) {
        const statement = db.prepare(sql)

        return {
          get: values => statement.get(values),
          all: values => {
            reads++

            return statement.all(values)
          }
        }
      }
    }

    addRequests(db, [...fakeRequests(100_000)])

    const { url, close } = await listen({ port: 0 }, makeApp(counting))

    t.after(close)

    const req = http.get(`${url}/exports/${version}`)

    req.on('error', () => {})
    await new Promise(resolve => req.on('response', res => res.once('data', resolve)))
    req.destroy()
    await setTimeout(200)

    assert.ok(reads > 0 && reads < 75, `read ${reads} groups`)
  })
}
