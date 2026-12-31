import { html } from 'octoris'

/**
 * Writes a time like 2026-12-31 23:59:59
 * @sig showTime : Number -> String
 */
function showTime (at) {
  return new Date(at).toISOString().slice(0, 19).replace('T', ' ')
}

/**
 * Makes a link that keeps the filters, except for the ones that change
 * @sig linkTo : (String, Object, Object) -> String
 */
function linkTo (path, text, changes) {
  const filled = Object.entries({ ...text, ...changes }).filter(([, value]) => value !== '')

  return `${path}?${new URLSearchParams(filled)}`
}

function importForm () {
  return html`<form id="import">
      <label>Add a log <input name="log" type="file" required></label>
      <button>Import</button>
      <p id="result" role="status"></p>
    </form>`
}

function searchForm ({ status, path, address, from, to }) {
  return html`<form action="/" class="search">
      <label>Status <input name="status" value="${status}" placeholder="404 or 4xx" size="10"></label>
      <label>Path has <input name="path" value="${path}" placeholder="/products"></label>
      <label>Address starts with <input name="address" value="${address}" placeholder="192.0.2."></label>
      <label>From <input name="from" type="datetime-local" value="${from}"></label>
      <label>To <input name="to" type="datetime-local" value="${to}"></label>
      <button>Search</button>
      <a href="/">Clear</a>
    </form>`
}

function requestRow ({ at, address, method, path, status, bytes }) {
  return html`<tr>
          <td>${showTime(at)}</td>
          <td>${status}</td>
          <td>${method}</td>
          <td class="path">${path}</td>
          <td>${address}</td>
          <td class="number">${bytes.toLocaleString('en')}</td>
        </tr>`
}

function requestTable (requests) {
  return html`<table>
      <thead>
        <tr><th>Time (UTC)</th><th>Status</th><th>Method</th><th>Path</th><th>Address</th><th class="number">Bytes</th></tr>
      </thead>
      <tbody>
        ${requests.map(requestRow)}
      </tbody>
    </table>`
}

function results ({ text, problem, requests, next }) {
  if (problem) {
    return html`<p role="alert">${problem}</p>`
  }

  return requests.length === 0
    ? html`<p>Nothing found.</p>`
    : html`<p><a href="${linkTo('/exports/stream', text, { before: '' })}">Download all of these as CSV</a></p>
    ${requestTable(requests)}
    ${next && html`<p><a href="${linkTo('/', text, { before: next })}">Older requests</a></p>`}`
}

/**
 * The page with the search and its results, text is what the user filled in
 * @sig homePage : { total : Number, text : Object, problem : String | undefined, requests : LoggedRequest[], next : String | undefined } -> Html
 */
export function homePage ({ total, text, problem, requests, next }) {
  return html`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Log explorer</title>
    <link rel="stylesheet" href="/public/style.css">
    <script type="module" src="/public/import.js"></script>
  </head>
  <body>
    <h1>Log explorer</h1>
    <p>There are ${total.toLocaleString('en')} requests in the database.</p>
    ${importForm()}
    ${searchForm(text)}
    ${results({ text, problem, requests, next })}
  </body>
</html>
`
}
