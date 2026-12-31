import { pickText } from 'octoris'

/**
 * Turns the query of a url into filters for a search.
 *
 * Filters :
 *   { lowest : Number
 *   , highest : Number
 *   , path : String
 *   , address : String
 *   , from : Number
 *   , to : Number
 *   , before : { at : Number, id : Number }
 *   }
 *
 * Only the ones a user filled in are there. A reader gives back undefined when it can not read the text
 */

const names = ['status', 'path', 'address', 'from', 'to', 'before']

/**
 * Reads one status like 404, or a group of them like 4xx
 * @sig readStatus : String -> Filters | undefined
 */
function readStatus (text) {
  if (/^[1-5]xx$/i.test(text)) {
    const lowest = Number(text[0]) * 100

    return { lowest, highest: lowest + 99 }
  }

  return /^[1-5]\d\d$/.test(text) ? { lowest: Number(text), highest: Number(text) } : undefined
}

/**
 * Reads a time like 2026-12-31T23:59, all times are in UTC
 * @sig readTime : String -> Number | undefined
 */
function readTime (text) {
  const at = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(text) ? Date.parse(`${text}Z`) : NaN

  return Number.isNaN(at) ? undefined : at
}

function readFrom (text) {
  const from = readTime(text)

  return from === undefined ? undefined : { from }
}

function readTo (text) {
  const to = readTime(text)

  return to === undefined ? undefined : { to }
}

/**
 * Reads where the previous page ended, made by writeCursor
 * @sig readCursor : String -> Filters | undefined
 */
function readCursor (text) {
  const [, at, id] = /^(\d{1,15})-(\d{1,15})$/.exec(text) ?? []

  return id === undefined ? undefined : { before: { at: Number(at), id: Number(id) } }
}

const readers = {
  status: { read: readStatus, help: 'The status has to look like 404 or 4xx' },
  path: { read: path => ({ path }) },
  address: { read: address => ({ address }) },
  from: { read: readFrom, help: 'The start has to look like 2026-12-31T23:59' },
  to: { read: readTo, help: 'The end has to look like 2026-12-31T23:59' },
  before: { read: readCursor, help: 'This page does not exist' }
}

/**
 * Writes where a page ended, for the link to the next one
 * @sig writeCursor : { at : Number, id : Number } -> String
 */
export function writeCursor ({ at, id }) {
  return `${at}-${id}`
}

/**
 * Reads the filters from a query, or says which one is wrong. The text is what the user filled in
 * @sig readFilters : Object -> { text : Object, filters : Filters, problem : String | undefined }
 */
export function readFilters (query) {
  const text = pickText(names, query)
  const results = names
    .filter(name => text[name].trim() !== '')
    .map(name => ({ help: readers[name].help, filters: readers[name].read(text[name].trim()) }))

  return {
    text,
    filters: Object.assign({}, ...results.map(({ filters }) => filters)),
    problem: results.find(({ filters }) => filters === undefined)?.help
  }
}
