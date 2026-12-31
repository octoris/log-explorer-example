import { test } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { listen } from 'octoris'
import { makeApp } from '../app.js'
import { openDatabase } from '../database.js'
import { fakeRequests } from '../logs/fake.js'
import { formatLine } from '../logs/format.js'
import { importLog } from '../logs/import.js'
import { parseLine } from '../logs/parse.js'
import { countRequests } from '../requests/requests.js'

// Splits bytes into pieces, to end one in the middle of a line or a character
async function * inPieces (bytes, size) {
  for (let i = 0; i < bytes.length; i += size) {
    yield bytes.subarray(i, i + size)
  }
}

function readAll (db) {
  return db.prepare('SELECT * FROM requests ORDER BY id').all().map(({ id, ...request }) => request)
}

async function start (t) {
  const db = openDatabase(':memory:')
  const { url, close } = await listen({ port: 0 }, makeApp(db))

  t.after(close)

  return { db, url }
}

test('parseLine() reads back what formatLine() writes', () => {
  for (const request of fakeRequests(500)) {
    assert.deepEqual(parseLine(formatLine(request)), request)
  }
})

test('parseLine() reads lines from real servers', () => {
  const start = '192.0.2.1 - jim [31/Dec/2026:23:00:00 -0130]'

  // The older format, with a - because nothing was sent
  assert.deepEqual(parseLine(`${start} "GET / HTTP/1.1" 304 -`), {
    at: Date.UTC(2027, 0, 1, 0, 30), address: '192.0.2.1', method: 'GET', path: '/', status: 304, bytes: 0, referrer: '-', agent: '-'
  })
  assert.equal(parseLine(`${start} "GET / HTTP/1.1" 200 5 "-" "a \\"quoted\\" agent"`).agent, 'a \\"quoted\\" agent')
})

test('parseLine() gives undefined for anything else', () => {
  for (const line of [
    'hello',
    '192.0.2.1 - - [not a time] "GET / HTTP/1.1" 200 5',
    '192.0.2.1 - - [31/Foo/2026:23:00:00 +0000] "GET / HTTP/1.1" 200 5',
    // Bots send garbage instead of a request, servers write that down as well
    '192.0.2.1 - - [31/Dec/2026:23:00:00 +0000] "\\x16\\x03\\x01" 400 5'
  ]) {
    assert.equal(parseLine(line), undefined, line)
  }
})

test('parseLine() stays fast for lines that are made to be slow', () => {
  const start = performance.now()

  for (const part of ['a', ' ', '"', '\\', '" "', 'a ', '[']) {
    parseLine(`192.0.2.1 - - [31/Dec/2026:23:00:00 +0000] "GET ${part.repeat(60_000 / part.length)}`)
    parseLine(`192.0.2.1 - - [31/Dec/2026:23:00:00 +0000] "GET / HTTP/1.1" 200 5 "${part.repeat(60_000 / part.length)}`)
    parseLine(part.repeat(60_000 / part.length))
  }

  assert.ok(performance.now() - start < 500)
})

test('importLog() does not care where the pieces of a file end', async () => {
  const requests = [...fakeRequests(20)].map((request, i) => ({ ...request, agent: `é🎉 ${i}` }))
  const bytes = Buffer.from(requests.map(formatLine).join('\r\n'))

  for (const size of [1, 7, 100, bytes.length]) {
    const db = openDatabase(':memory:')

    assert.deepEqual(await importLog(db, inPieces(bytes, size)), { added: 20, skipped: 0 })
    assert.deepEqual(readAll(db), requests, `${size} bytes`)
  }
})

test('PUT /logs adds a log and counts the lines it could not read', async t => {
  const { db, url } = await start(t)
  const lines = [...fakeRequests(3000)].map(formatLine)
  const res = await fetch(`${url}/logs`, { method: 'PUT', body: ['nonsense', '', ...lines, ''].join('\n') })

  assert.equal(res.status, 201)
  assert.deepEqual(await res.json(), { added: 3000, skipped: 1 })
  assert.equal(countRequests(db), 3000)
})

test('PUT /logs refuses a file without lines', async t => {
  const { db, url } = await start(t)
  const res = await fetch(`${url}/logs`, { method: 'PUT', body: 'x'.repeat(5_000_000) })

  assert.equal(res.status, 400)
  assert.deepEqual(await res.json(), { error: 'A line in this file is too long' })
  assert.equal(countRequests(db), 0)
})

test('PUT /logs keeps what it has when the user leaves halfway', async t => {
  t.mock.method(console, 'error', () => {})

  const { db, url } = await start(t)
  const lines = [...fakeRequests(100)].map(formatLine)
  const req = http.request(`${url}/logs`, { method: 'PUT', headers: { 'content-length': 1_000_000 } })

  req.on('error', () => {})
  req.write(lines.join('\n') + '\n')

  while (countRequests(db) === 0) {
    await new Promise(resolve => setImmediate(resolve))
  }

  const closed = new Promise(resolve => req.on('close', resolve))

  req.destroy()
  await closed
  await new Promise(resolve => setTimeout(resolve, 50))

  assert.equal(countRequests(db), 100)
  assert.equal((await fetch(url)).status, 200)
  assert.equal(console.error.mock.callCount(), 0)
})
