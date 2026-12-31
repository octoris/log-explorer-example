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
 * Picks the filters that need a condition in the query, with their values
 * @sig pickConditions : Filters -> { names : String[], values : Object }
 */
function pickConditions (filters) {
  const names = Object.keys(conditions).filter(name => filters[name] !== undefined)

  return { names, values: Object.fromEntries(names.map(name => [name, filters[name]])) }
}

/**
 * Goes through all requests from new to old, and gives the ones that match. It does that in small groups,
 * because one query that has to look at every row would keep all other visitors waiting.
 * The limit is how many it can give for one group, everything by default
 * @sig findGroups : (Database, Filters, { groupSize : Number, limit : Number }) -> AsyncIterator LoggedRequest[]
 */
export async function * findGroups (db, { from = 0, ...filters }, { groupSize = rowsAtOnce, limit = groupSize } = {}) {
  const { names, values } = pickConditions(filters)
  const edges = db.prepare(findEdge)
  const matches = db.prepare(findMatches(names))
  let place = findStart(filters)

  while (place) {
    const edge = edges.get({ ...place, from, skip: groupSize - 1 })

    yield matches.all({ ...values, ...place, edgeAt: edge?.at ?? from, edgeId: edge?.id ?? 0, limit })
    place = edge

    // Lets other visitors go in between
    await setImmediate()
  }
}

/**
 * Finds every match with one query, so everyone has to wait until it is done and all of them are in memory
 * @sig findAll : (Database, Filters) -> LoggedRequest[]
 */
export function findAll (db, { from = 0, ...filters }) {
  const { names, values } = pickConditions(filters)

  return db.prepare(findMatches(names)).all({ ...values, ...findStart(filters), edgeAt: from, edgeId: 0, limit: end.id })
}

/**
 * Finds a page of requests, from new to old
 * @sig search : (Database, Filters, Number) -> Promise { requests : LoggedRequest[], next : { at : Number, id : Number } | undefined }
 */
export async function search (db, filters, groupSize) {
  const found = []

  // One more than fits on the page tells if there is a next one
  for await (const group of findGroups(db, filters, { groupSize, limit: pageSize + 1 })) {
    found.push(...group)

    if (found.length > pageSize) {
      break
    }
  }

  const requests = found.slice(0, pageSize)
  const { at, id } = requests.at(-1) ?? {}

  return { requests, next: found.length > pageSize ? { at, id } : undefined }
}
