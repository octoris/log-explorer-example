import { makeChart } from './chart.js'

const status = document.querySelector('#status')
const rows = [...document.querySelectorAll('[data-version]')]
const drawMemory = makeChart(document.querySelector('#memory'))
const drawPage = makeChart(document.querySelector('#page'))

function wait (ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function secondsSince (start) {
  return (performance.now() - start) / 1000
}

function showSeconds (value) {
  return `${value.toFixed(2)} s`
}

function showMs (value) {
  return `${Math.round(value).toLocaleString('en')} ms`
}

function highest (points) {
  return Math.max(...points.map(([, value]) => value))
}

/**
 * Downloads a file and throws it away, gives back how long it took to start and to finish
 * @sig download : (String, Number) -> Promise { first : Number, total : Number }
 */
async function download (version, start) {
  const response = await fetch(`/exports/${version}`, { cache: 'no-store' })

  if (!response.ok) {
    throw new Error(`The server answered with a ${response.status}`)
  }

  const reader = response.body.getReader()
  let first
  let part

  do {
    part = await reader.read()
    first ??= secondsSince(start)
  } while (!part.done)

  return { first, total: secondsSince(start) }
}

/**
 * Keeps opening the home page until it is told to stop
 * @sig keepVisiting : (Run, Number) -> Promise undefined
 */
async function keepVisiting (run, start) {
  while (run.isRunning) {
    const begin = performance.now()

    await (await fetch('/', { cache: 'no-store' })).text()
    run.page.push([secondsSince(start), performance.now() - begin])
    await wait(50)
  }
}

function showResults (row, { total, first, memory, blocked, page }) {
  const values = {
    total: showSeconds(total),
    first: showSeconds(first),
    memory: `${Math.round(highest(memory)).toLocaleString('en')} MB`,
    blocked: showMs(blocked),
    page: showMs(highest(page))
  }

  Object.entries(values).forEach(([name, value]) => {
    row.querySelector(`[data-value="${name}"]`).textContent = value
  })
}

/**
 * Runs one version, and calls onChange every time there is something new to show.
 * The silence is how many seconds ago the server last said something
 * @sig runVersion : (Run, { silence : Number } -> undefined) -> Promise { first : Number, total : Number }
 */
async function runVersion (run, onChange) {
  await fetch('/benchmark/clear', { method: 'POST' })

  const live = new EventSource('/benchmark/live')

  const { data } = await new Promise(resolve => live.addEventListener('message', resolve, { once: true }))
  const start = performance.now()
  let lastAnswer = start

  run.memory.push([0, JSON.parse(data).memory / 1_000_000])

  live.addEventListener('message', ({ data }) => {
    const { memory, blocked } = JSON.parse(data)

    run.memory.push([secondsSince(start), memory / 1_000_000])
    run.blocked = Math.max(run.blocked, blocked)
    lastAnswer = performance.now()
  })

  const timer = setInterval(() => onChange({ silence: secondsSince(lastAnswer) }), 100)

  const visits = keepVisiting(run, start)

  try {
    const times = await download(run.version, start)

    // The last numbers of the server come in a little later
    await wait(600)

    return times
  } finally {
    run.isRunning = false
    clearInterval(timer)
    live.close()
    await visits
  }
}

async function runAll () {
  const runs = []

  function drawAll () {
    drawMemory(runs.map(({ label, slot, memory }) => ({ label, slot, points: memory })))
    drawPage(runs.map(({ label, slot, page }) => ({ label, slot, points: page })))
  }

  for (const [i, row] of rows.entries()) {
    const { version, label } = row.dataset
    const run = { version, label, slot: i + 1, memory: [], page: [], blocked: 0, isRunning: true }

    runs.push(run)

    const times = await runVersion(run, ({ silence }) => {
      status.textContent = silence > 1 ? `Running: ${label}, no answer from the server for ${silence.toFixed(1)} s` : `Running: ${label}`
      drawAll()
    })

    showResults(row, { ...run, ...times })
    drawAll()
  }

  status.textContent = 'Done'
}

/**
 * Makes a button do something, and says so when that goes wrong
 * @sig onClick : (Element | null, () -> Promise undefined) -> undefined
 */
function onClick (button, action) {
  button?.addEventListener('click', async () => {
    button.disabled = true

    try {
      await action()
    } catch (error) {
      status.textContent = `Something went wrong: ${error.message}`
    } finally {
      button.disabled = false
    }
  })
}

onClick(document.querySelector('#run'), runAll)
onClick(document.querySelector('#fill'), async () => {
  status.textContent = 'Adding requests, this takes a few seconds'
  await fetch('/benchmark/fill', { method: 'POST' })
  location.reload()
})
