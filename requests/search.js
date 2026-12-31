import { setImmediate } from 'node:timers/promises'

const pageSize = 50
const rowsAtOnce = 5000

// Comes after every request there can be
const end = { at: Number.MAX_SAFE_INTEGER, id: Number.MAX_SAFE_INTEGER }

const conditions = {
  lowest: 'status >= :lowest',
  highest: 'status <= :highest',
  path: 'instr(path, :path) > 0',
  address: 'substr(address, 1, length(:address)) = :address'
}

// Only uses the index, so skipping a lot of rows is quick
const findEdge = `
  SELECT at, id FROM requests
  WHERE (at, id) < (:at, :id) AND at >= :from
  ORDER BY at DESC, id DESC
  LIMIT 1 OFFSET :skip
`

/**
 * Writes the query that looks for matches between two places
 * @sig findMatches : String[] -> String
 */
function findMatches (names) {
  return `
    SELECT * FROM requests
    WHERE ${['(at, id) < (:at, :id)', '(at, id) >= (:edgeAt, :edgeId)', ...names.map(name => conditions[name])].join(' AND ')}
    ORDER BY at DESC, id DESC
    LIMIT :limit
  `
}

/**
 * Picks where to start: after the previous page, at the end time, or at the newest request
 * @sig findStart : Filters -> { at : Number, id : Number }
 */
function findStart ({ before, to }) {
  return before ?? (to === undefined ? end : { ...end, at: to })
}

/**
 * Finds a page of requests, from new to old. It goes through the database in small groups so one query
 * doesn't hold up the line for everyone
 * @sig search : (Database, Filters, Number) -> Promise { requests : LoggedRequest[], next : { at : Number, id : Number } | undefined }
 */
export async function search (db, { from = 0, ...filters }, groupSize = rowsAtOnce) {
  const names = Object.keys(conditions).filter(name => filters[name] !== undefined)
  const values = Object.fromEntries(names.map(name => [name, filters[name]]))
  const edges = db.prepare(findEdge)
  const matches = db.prepare(findMatches(names))
  const found = []
  let place = findStart(filters)

  // One more than fits on the page tells if there is a next one
  while (place && found.length <= pageSize) {
    const edge = edges.get({ ...place, from, skip: groupSize - 1 })

    found.push(...matches.all({
      ...values,
      ...place,
      edgeAt: edge?.at ?? from,
      edgeId: edge?.id ?? 0,
      limit: pageSize + 1 - found.length
    }))
    place = edge

    // Lets other visitors go in between
    await setImmediate()
  }

  const requests = found.slice(0, pageSize)
  const { at, id } = requests.at(-1) ?? {}

  return { requests, next: found.length > pageSize ? { at, id } : undefined }
}
