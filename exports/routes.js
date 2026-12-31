import { GET, json, send, withHeaders } from 'octoris'
import { readFilters } from '../requests/filters.js'
import { versions } from './versions.js'

const headers = {
  'content-type': 'text/csv; charset=utf-8',
  'content-disposition': 'attachment; filename="requests.csv"'
}

/**
 * A route for every version of the export
 * @sig exportRoutes : Database -> Route[]
 */
export function exportRoutes (db) {
  return Object.entries(versions).map(([name, makeFile]) => GET(`/exports/${name}`, ({ query }) => {
    const { filters, problem } = readFilters(query)

    return problem
      ? json(400, { error: problem })
      : withHeaders(headers, send(200, makeFile(db, filters)))
  }))
}
