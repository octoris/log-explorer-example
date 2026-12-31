import { html } from 'octoris'

/**
 * What every page has around its content
 * @sig layout : { title : String, script : String, content : Html } -> Html
 */
export function layout ({ title, script, content }) {
  return html`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title}</title>
    <link rel="stylesheet" href="/public/style.css">
    <script type="module" src="/public/${script}"></script>
  </head>
  <body>
    <nav><a href="/">Search</a> <a href="/benchmark">Benchmark</a></nav>
    ${content}
  </body>
</html>
`
}
