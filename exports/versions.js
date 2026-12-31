import { Readable } from 'node:stream'
import { findAll, findGroups } from '../requests/search.js'
import { header, toLines } from './csv.js'

// Writing the lines takes longer than finding them, so these groups are smaller than for a search
const groupSize = 1000

/**
 * Different ways to make the same file, to see what each of them costs.
 *
 * Version : (Database, Filters) -> String | Readable
 */

/**
 * Loads everything first, the way most people start
 * @sig fromMemory : Version
 */
function fromMemory (db, filters) {
  return header + toLines(findAll(db, filters))
}

/**
 * Makes the file one group of rows at a time
 * @sig writeGroups : (Database, Filters) -> AsyncIterator String
 */
async function * writeGroups (db, filters) {
  yield header

  for await (const group of findGroups(db, filters, { groupSize })) {
    yield toLines(group)
  }
}

/**
 * Sends every group as soon as it is there
 * A slow download also slows down the reading so we only keep a few groups in memory
 * @sig fromStream : Version
 */
function fromStream (db, filters) {
  return Readable.from(writeGroups(db, filters))
}

export const versions = { memory: fromMemory, stream: fromStream }
