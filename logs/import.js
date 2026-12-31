import { setImmediate } from 'node:timers/promises'
import { addRequests } from '../requests/requests.js'
import { readLines } from './lines.js'
import { parseLine } from './parse.js'

/**
 * Reads a log and saves its requests a piece at a time, so the file can be larger than the memory.
 * Lines in another format are skipped. When it stops halfway, everything before that is kept
 * @sig importLog : (Database, AsyncIterator Uint8Array) -> Promise { added : Number, skipped : Number }
 */
export async function importLog (db, source) {
  let added = 0
  let skipped = 0

  for await (const lines of readLines(source)) {
    const filled = lines.map(line => line.trimEnd()).filter(line => line !== '')
    const requests = filled.map(parseLine).filter(request => request !== undefined)

    addRequests(db, requests)
    added += requests.length
    skipped += filled.length - requests.length

    // Saving blocks the server, this lets other visitors go in between
    await setImmediate()
  }

  return { added, skipped }
}
