import path from 'node:path'
import { GET, router, serveStatic, withSameOrigin } from 'octoris'
import { exportRoutes } from './exports/routes.js'
import { logRoutes } from './logs/routes.js'
import { requestRoutes } from './requests/routes.js'

const publicFolder = path.join(import.meta.dirname, 'public')

/**
 * Makes the app for a database, so that tests can bring their own
 * @sig makeApp : Database -> Handler
 */
export function makeApp (db) {
  return withSameOrigin({}, router([
    GET('/public/*', serveStatic({ root: publicFolder })),
    logRoutes(db),
    requestRoutes(db),
    exportRoutes(db)
  ]))
}
