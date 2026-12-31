import { GET, json, send } from 'octoris'
import { homePage } from '../pages/home.js'
import { readFilters, writeCursor } from './filters.js'
import { countRequests } from './requests.js'
import { search } from './search.js'

const nothing = { requests: [], next: undefined }

/**
 * The routes for searching, as a page and as json
 * @sig requestRoutes : Database -> Route[]
 */
export function requestRoutes (db) {
  async function showRequests ({ query }) {
    const { text, filters, problem } = readFilters(query)
    const { requests, next } = problem ? nothing : await search(db, filters)

    return send(problem ? 400 : 200, homePage({
      total: countRequests(db),
      text,
      problem,
      requests,
      next: next && writeCursor(next)
    }))
  }

  async function listRequests ({ query }) {
    const { filters, problem } = readFilters(query)

    if (problem) {
      return json(400, { error: problem })
    }

    const { requests, next } = await search(db, filters)

    return json(200, { requests, next: next ? writeCursor(next) : null })
  }

  return [
    GET('/', showRequests),
    GET('/api/requests', listRequests)
  ]
}
