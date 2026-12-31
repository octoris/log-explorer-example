import { GET, html, router, send } from 'octoris'
import { countRequests } from './requests/requests.js'

/**
 * Makes the app for a database, so that tests can bring their own
 * @sig makeApp : Database -> Handler
 */
export function makeApp (db) {
  function home () {
    return send(200, html`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Log explorer</title>
  </head>
  <body>
    <h1>Log explorer</h1>
    <p>There are ${countRequests(db).toLocaleString('en')} requests in the database.</p>
  </body>
</html>
`)
  }

  return router([
    GET('/', home)
  ])
}
