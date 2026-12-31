import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openDatabase } from '../database.js'
import { fakeRequests } from '../logs/fake.js'
import { addRequests, countRequests } from '../requests/requests.js'

test('addRequests() saves every part of a request', () => {
  const db = openDatabase(':memory:')
  const requests = [...fakeRequests(50)]

  addRequests(db, requests)

  const saved = db.prepare('SELECT * FROM requests ORDER BY id').all()

  assert.equal(countRequests(db), 50)
  assert.deepEqual(saved.map(({ id, ...request }) => request), requests)
})

test('addRequests() saves nothing when one of them is broken', () => {
  const db = openDatabase(':memory:')
  const [first, second] = fakeRequests(2)

  assert.throws(() => addRequests(db, [first, { ...second, status: 'broken' }]))
  assert.equal(countRequests(db), 0)

  // The database still has to work after that
  addRequests(db, [first])
  assert.equal(countRequests(db), 1)
})
