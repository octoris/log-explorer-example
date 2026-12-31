import { html } from 'octoris'

/**
 * The home page
 * @sig homePage : { total : Number } -> Html
 */
export function homePage ({ total }) {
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
    <form id="import">
      <label>Add a log <input name="log" type="file" required></label>
      <button>Import</button>
      <p id="result" role="status"></p>
    </form>
  </body>
</html>
`
}
