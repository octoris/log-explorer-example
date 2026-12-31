import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeApp } from '../app.js'
import { openDatabase } from '../database.js'
import { fakeRequests } from '../logs/fake.js'
import { readFilters } from '../requests/filters.js'
import { addRequests } from '../requests/requests.js'
import { search } from '../requests/search.js'

const requests = [...fakeRequests(3000)]
const middle = requests[1500].at

function openFilled (list = requests) {
  const db = openDatabase(':memory:')

  addRequests(db, list)

  return db
}

// Goes through every page, and gives back the ids in the order they were shown
async function findIds (db, filters, groupSize) {
  const ids = []
  let before

  do {
    const page = await search(db, { ...filters, ...(before && { before }) }, groupSize)

    ids.push(...page.requests.map(({ id }) => id))
    before = page.next
  } while (before)

  return ids
}

test('search() finds the same as looking at every request, however large the groups are', async () => {
  const db = openFilled()
  const cases = [
    [{}, () => true],
    [{ lowest: 404, highest: 404 }, ({ status }) => status === 404],
    [{ lowest: 400, highest: 499 }, ({ status }) => status >= 400 && status < 500],
    [{ path: 'item-1' }, ({ path }) => path.includes('item-1')],
    [{ address: '192.0.2.1' }, ({ address }) => address.startsWith('192.0.2.1')],
    [{ from: middle }, ({ at }) => at >= middle],
    [{ to: middle }, ({ at }) => at <= middle],
    [{ from: middle, to: middle }, ({ at }) => at === middle],
    [{ lowest: 500, highest: 599, path: 'search', from: middle }, ({ status, path, at }) => status >= 500 && path.includes('search') && at >= middle],
    [{ path: 'nothing has this' }, () => false]
  ]

  for (const [filters, isMatch] of cases) {
    const expected = requests.flatMap((request, i) => isMatch(request) ? [i + 1] : []).reverse()

    for (const groupSize of [1, 7, 50, 5000]) {
      // Going one by one through everything is slow, a few of them is enough
      if (groupSize > 1 || expected.length < 500) {
        assert.deepEqual(await findIds(db, filters, groupSize), expected, `${JSON.stringify(filters)} in groups of ${groupSize}`)
      }
    }
  }
})

test('search() goes by time, also when an older log was added later', async () => {
  const db = openFilled([...requests.slice(100, 200), ...requests.slice(0, 100)])
  const { requests: found } = await search(db, {})

  assert.deepEqual(found.map(({ at }) => at), requests.slice(150, 200).map(({ at }) => at).reverse())
})

test('readFilters() reads what a user filled in and leaves out the rest', () => {
  const { filters, problem } = readFilters({ status: '4xx', path: ' /a ', address: '', from: '2026-01-01T00:00', before: '5-6', other: 'x' })

  assert.equal(problem, undefined)
  assert.deepEqual(filters, { lowest: 400, highest: 499, path: '/a', from: Date.UTC(2026, 0, 1), before: { at: 5, id: 6 } })
})

test('readFilters() says what is wrong', () => {
  for (const [query, pattern] of [
    [{ status: 'abc' }, /404 or 4xx/],
    [{ status: '4x' }, /404 or 4xx/],
    [{ from: 'yesterday' }, /The start/],
    [{ to: '2026-99-99T00:00' }, /The end/],
    [{ before: '1-2-3' }, /does not exist/]
  ]) {
    assert.match(readFilters(query).problem, pattern)
  }
})

test('GET / shows the results and a link to older ones', async () => {
  const app = makeApp(openFilled())
  const query = { status: '404', path: '/' }
  const first = await app({ method: 'GET', path: '/', query })
  const link = /href="\/\?([^"]+)">Older/.exec(first.body)[1].replaceAll('&amp;', '&')
  const second = await app({ method: 'GET', path: '/', query: Object.fromEntries(new URLSearchParams(link)) })

  assert.equal(first.status, 200)
  assert.equal(first.body.match(/<td>404<\/td>/g).length, 50)
  assert.equal(second.body.match(/<td>404<\/td>/g).length, 50)
  assert.notEqual(first.body, second.body)
  assert.match(second.body, /name="status" value="404"/)
})

test('GET / keeps scripts from a log or a url out of the page', async () => {
  const evil = '"><script>alert(1)</script>'
  const app = makeApp(openFilled([{ ...requests[0], path: evil, address: evil, method: evil }]))
  const { body } = await app({ method: 'GET', path: '/', query: { path: '"><script>' } })

  assert.match(body, /&lt;script&gt;alert/)
  assert.doesNotMatch(body, /<script>/)
})

test('GET / explains a wrong filter', async () => {
  const { status, body } = await makeApp(openFilled())({ method: 'GET', path: '/', query: { status: 'abc' } })

  assert.equal(status, 400)
  assert.match(body, /has to look like 404 or 4xx/)
})

test('GET /api/requests gives the same as json', async () => {
  const app = makeApp(openFilled())
  const first = JSON.parse((await app({ method: 'GET', path: '/api/requests', query: { status: '5xx' } })).body)
  const second = JSON.parse((await app({ method: 'GET', path: '/api/requests', query: { status: '5xx', before: first.next } })).body)
  const none = JSON.parse((await app({ method: 'GET', path: '/api/requests', query: { path: '\' OR 1=1 --' } })).body)

  assert.equal(first.requests.length, 50)
  assert.ok(first.requests.every(({ status }) => status >= 500))
  assert.ok(second.requests[0].at <= first.requests.at(-1).at)
  assert.deepEqual(none, { requests: [], next: null })
  assert.equal((await app({ method: 'GET', path: '/api/requests', query: { to: 'x' } })).status, 400)
})
