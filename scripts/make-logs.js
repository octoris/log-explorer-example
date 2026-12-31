import { createWriteStream } from 'node:fs'
import { mkdir, stat } from 'node:fs/promises'
import path from 'node:path'
import { pipeline } from 'node:stream/promises'
import { fakeRequests } from '../logs/fake.js'
import { formatLine } from '../logs/format.js'

/**
 * Makes a log file with fake requests: npm run make-logs -- 1000000
 */

const linesPerWrite = 1000

/**
 * Reads how many lines to make, underscores are fine too
 * @sig readCount : String -> Number
 */
function readCount (text) {
  const count = Number(text.replaceAll('_', ''))

  if (!Number.isInteger(count) || count < 1) {
    console.error(`I need a whole number of lines, but I got "${text}".\n\nTry something like this:\n\n    npm run make-logs -- 1000000\n`)
    process.exit(1)
  }

  return count
}

/**
 * Turns requests into text, with many lines at once because writing each one by itself is slow
 * @sig toText : Iterator LoggedRequest -> Iterator String
 */
function * toText (requests) {
  let lines = []

  for (const request of requests) {
    lines.push(formatLine(request))

    if (lines.length === linesPerWrite) {
      yield lines.join('\n') + '\n'
      lines = []
    }
  }

  if (lines.length > 0) {
    yield lines.join('\n') + '\n'
  }
}

const count = readCount(process.argv[2] ?? '100000')
const folder = path.join(import.meta.dirname, '..', 'data')
const file = path.join(folder, `access-${count}.log`)

await mkdir(folder, { recursive: true })
await pipeline(toText(fakeRequests(count)), createWriteStream(file))

const { size } = await stat(file)

console.log(`Made ${count.toLocaleString('en')} lines (${(size / 1_000_000).toFixed(1)} MB) in data/${path.basename(file)}`)
