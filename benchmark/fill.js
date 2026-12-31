import { setImmediate } from 'node:timers/promises'
import { fakeRequests } from '../logs/fake.js'
import { addRequests } from '../requests/requests.js'

const groupSize = 1000

/**
 * Puts items together in groups. The take of an iterator can not do this, that one closes it after the first group
 * @sig inGroups : Iterator a -> Iterator a[]
 */
function * inGroups (items) {
  let group = []

  for (const item of items) {
    group.push(item)

    if (group.length === groupSize) {
      yield group
      group = []
    }
  }

  yield group
}

/**
 * Fills the database with fake requests, so there is something to measure
 * @sig fill : (Database, Number) -> Promise undefined
 */
export async function fill (db, count) {
  for (const group of inGroups(fakeRequests(count))) {
    addRequests(db, group)

    // Lets other visitors go in between
    await setImmediate()
  }
}
