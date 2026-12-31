import path from 'node:path'
import { GET, router, serveStatic, withSameOrigin } from 'octoris'
import { benchmarkRoutes } from './benchmark/routes.js'
import { exportRoutes } from './exports/routes.js'
import { logRoutes } from './logs/routes.js'
import { requestRoutes } from './requests/routes.js'

const publicFolder = path.join(import.meta.dirname, 'public')

/**
 * Makes the app for a database, so that tests can bring their own.
 * The signal tells responses without an end that the server wants to stop
 * @sig makeApp : (Database, { signal : AbortSignal, fillCount : Number }) -> Handler
 */
export function makeApp (db, options = {}) {
  return withSameOrigin({}, router([
    GET('/public/*', serveStatic({ root: publicFolder })),
    logRoutes(db),
    requestRoutes(db),
    exportRoutes(db),
    benchmarkRoutes(db, options)
  ]))
}
