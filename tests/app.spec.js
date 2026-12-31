import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeApp } from '../app.js'
import { openDatabase } from '../database.js'
import { fakeRequests } from '../logs/fake.js'
import { addRequests } from '../requests/requests.js'

test('the home page shows how many requests there are', async () => {
  const db = openDatabase(':memory:')

  addRequests(db, [...fakeRequests(1200)])

  const { status, body } = await makeApp(db)({ method: 'GET', path: '/' })

  assert.equal(status, 200)
  assert.match(body, /There are 1,200 requests/)
})
