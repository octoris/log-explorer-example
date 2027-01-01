import { html } from 'octoris'
import { layout } from './layout.js'

const labels = { memory: 'Everything in memory', stream: 'Stream', kyanite: 'Stream with Kyanite' }

function fillForm (fillCount) {
  return html`<p>There is nothing to export yet.</p>
    <button id="fill">Add ${fillCount.toLocaleString('en')} fake requests</button>`
}

function runForm (total) {
  return html`<p>Downloads all ${total.toLocaleString('en')} requests as CSV, once with every version. In the meantime it keeps opening the home page, to see what other visitors notice.</p>
    <button id="run">Run</button>`
}

function legendItem (name, i) {
  return html`<li><span class="key series-${i + 1}"></span>${labels[name] ?? name}</li>`
}

function resultRow (name, i) {
  return html`<tr data-version="${name}" data-label="${labels[name] ?? name}">
          <th scope="row"><span class="key series-${i + 1}"></span>${labels[name] ?? name}</th>
          <td data-value="total">–</td>
          <td data-value="first">–</td>
          <td data-value="memory">–</td>
          <td data-value="blocked">–</td>
          <td data-value="page">–</td>
        </tr>`
}

function chart ({ id, title }) {
  return html`<figure>
        <figcaption>${title}</figcaption>
        <svg id="${id}" viewBox="0 0 560 240" role="img" aria-label="${title}, the numbers are in the table below"></svg>
        <div class="tooltip" hidden></div>
      </figure>`
}

/**
 * The page with the live benchmark
 * @sig benchmarkPage : { total : Number, fillCount : Number, names : String[], computer : String } -> Html
 */
export function benchmarkPage ({ total, fillCount, names, computer }) {
  return layout({
    title: 'Benchmark - Log explorer',
    script: 'benchmark.js',
    content: html`<h1>Benchmark</h1>
    ${total === 0 ? fillForm(fillCount) : runForm(total)}
    <p id="status" role="status"></p>
    <ul class="legend">${names.map(legendItem)}</ul>
    <div class="charts">
      ${chart({ id: 'memory', title: 'Memory in use (MB)' })}
      ${chart({ id: 'page', title: 'Time to open the home page (ms)' })}
    </div>
    <p class="note">Seconds since the download started. A faint line means the server was too busy to answer.</p>
    <table>
      <thead>
        <tr>
          <th>Version</th>
          <th class="number">Whole file</th>
          <th class="number">Until it starts</th>
          <th class="number">Most memory</th>
          <th class="number">Longest block</th>
          <th class="number">Slowest page</th>
        </tr>
      </thead>
      <tbody class="results">
        ${names.map(resultRow)}
      </tbody>
    </table>
    <p class="note">${computer}. When your browser runs on the same computer, it takes some of the time as well.</p>`
  })
}
