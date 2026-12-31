import path from 'node:path'
import { GET, router, send, serveStatic, withSameOrigin } from 'octoris'
import { logRoutes } from './logs/routes.js'
import { homePage } from './pages/home.js'
import { countRequests } from './requests/requests.js'

const publicFolder = path.join(import.meta.dirname, 'public')

/**
 * Makes the app for a database, so that tests can bring their own
 * @sig makeApp : Database -> Handler
 */
export function makeApp (db) {
  function home () {
    return send(200, homePage({ total: countRequests(db) }))
  }

  return withSameOrigin({}, router([
    GET('/', home),
    GET('/public/*', serveStatic({ root: publicFolder })),
    logRoutes(db)
  ]))
}
