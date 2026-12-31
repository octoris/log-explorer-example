import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fakeRequests } from '../logs/fake.js'
import { formatLine } from '../logs/format.js'

test('formatLine() writes the format of nginx and Apache', () => {
  const line = formatLine({
    at: Date.UTC(2026, 11, 3, 4, 5, 6),
    address: '192.0.2.1',
    method: 'GET',
    path: '/search?q=a',
    status: 200,
    bytes: 512,
    referrer: '-',
    agent: 'curl/8.15.0'
  })

  assert.equal(line, '192.0.2.1 - - [03/Dec/2026:04:05:06 +0000] "GET /search?q=a HTTP/1.1" 200 512 "-" "curl/8.15.0"')
})

test('fakeRequests() gives the same requests for the same seed', () => {
  assert.deepEqual([...fakeRequests(100, 5)], [...fakeRequests(100, 5)])
  assert.notDeepEqual([...fakeRequests(100, 5)], [...fakeRequests(100, 6)])
})

test('fakeRequests() goes from old to new and has errors to look for', () => {
  const requests = [...fakeRequests(5000)]
  const statuses = new Set(requests.map(({ status }) => status))

  assert.ok(requests.every(({ at }, i) => i === 0 || at >= requests[i - 1].at))
  assert.ok([200, 304, 404, 500].every(status => statuses.has(status)))
})
