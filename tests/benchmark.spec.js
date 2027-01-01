import { test } from 'node:test'
import assert from 'node:assert/strict'
import { listen } from 'octoris'
import { makeApp } from '../app.js'
import { openDatabase } from '../database.js'
import { countRequests } from '../requests/requests.js'

test('the page offers to add requests when there are none', async () => {
  const app = makeApp(openDatabase(':memory:'), { fillCount: 2500 })
  const empty = await app({ method: 'GET', path: '/benchmark' })

  assert.match(empty.body, /Add 2,500 fake requests/)
  assert.equal((await app({ method: 'POST', path: '/benchmark/fill' })).status, 201)

  const filled = await app({ method: 'GET', path: '/benchmark' })

  assert.match(filled.body, /Downloads all 2,500 requests/)
  assert.match(filled.body, /data-version="memory"[^]*data-version="stream"[^]*data-version="kyanite"/)
})

test('POST /benchmark/fill adds the requests only once', async () => {
  const db = openDatabase(':memory:')
  const app = makeApp(db, { fillCount: 2500 })
  const answers = await Promise.all([1, 2].map(() => app({ method: 'POST', path: '/benchmark/fill' })))

  assert.deepEqual(answers.map(({ status }) => status).sort(), [201, 409])
  assert.equal(countRequests(db), 2500)
})

test('GET /benchmark/live keeps sending numbers, and lets the server stop', async () => {
  const stopping = new AbortController()
  const { url, close } = await listen({ port: 0 }, makeApp(openDatabase(':memory:'), { signal: stopping.signal }))
  const response = await fetch(`${url}/benchmark/live`)
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()

  assert.equal(response.headers.get('content-type'), 'text/event-stream')

  for (let i = 0; i < 2; i++) {
    const { value } = await reader.read()
    const { memory, blocked } = JSON.parse(value.replace('data: ', ''))

    assert.ok(memory > 1_000_000 && blocked >= 0)
  }

  const start = performance.now()

  stopping.abort()
  await close()
  assert.ok(performance.now() - start < 1000)
  assert.ok((await reader.read()).done)
})
