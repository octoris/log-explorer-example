import { Readable } from 'node:stream'
import { into, map, through } from 'kyanite'
import { findAll, findGroups } from '../requests/search.js'
import { header, toLine, toLines } from './csv.js'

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

/**
 * Turns groups of rows into pieces of the file, with steps from Kyanite
 * Every group becomes one piece, because sending a million single lines takes much longer
 * @sig toPieces : AsyncIterator LoggedRequest[] -> AsyncIterator String
 */
const toPieces = through([map(into('', [map(toLine)]))])

/**
 * Makes the same file as the stream, but out of steps that can be reused
 * @sig writePieces : (Database, Filters) -> AsyncIterator String
 */
async function * writePieces (db, filters) {
  yield header
  yield * toPieces(findGroups(db, filters, { groupSize }))
}

/**
 * Sends the pieces as soon as they are there, just like the stream
 * @sig fromKyanite : Version
 */
function fromKyanite (db, filters) {
  return Readable.from(writePieces(db, filters))
}

export const versions = { memory: fromMemory, stream: fromStream, kyanite: fromKyanite }
