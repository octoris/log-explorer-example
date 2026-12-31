/**
 * Draws lines over time as svg.
 *
 * Series : { label : String, slot : Number, points : [Number, Number][] }
 */

const width = 560
const height = 240
const plot = { left: 52, right: 548, top: 12, bottom: 214 }

// With more time than this between two points, nobody knows what happened in between
const longestGap = 1

function svgElement (name, attributes, text = '') {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name)

  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value))
  element.textContent = text

  return element
}

/**
 * Finds round numbers for an axis, around four of them
 * @sig makeTicks : Number -> Number[]
 */
function makeTicks (highest) {
  const rough = highest / 4
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 5, 10].map(size => size * power).find(size => size >= rough)

  return Array.from({ length: Math.ceil(highest / step) + 1 }, (_, i) => i * step)
}

/**
 * Works out where a point goes
 * @sig makeScales : Series[] -> { x : Number -> Number, y : Number -> Number, xTicks : Number[], yTicks : Number[] }
 */
function makeScales (series) {
  const points = series.flatMap(({ points }) => points)
  const xTicks = makeTicks(Math.max(4, ...points.map(([x]) => x)))
  const yTicks = makeTicks(Math.max(4, ...points.map(([, y]) => y)))

  return {
    x: value => plot.left + value / xTicks.at(-1) * (plot.right - plot.left),
    y: value => plot.bottom - value / yTicks.at(-1) * (plot.bottom - plot.top),
    xTicks,
    yTicks
  }
}

function drawAxes ({ x, y, xTicks, yTicks }) {
  return [
    ...yTicks.map(tick => svgElement('line', { class: tick === 0 ? 'axis' : 'grid', x1: plot.left, x2: plot.right, y1: y(tick), y2: y(tick) })),
    ...yTicks.map(tick => svgElement('text', { x: plot.left - 8, y: y(tick) + 4, 'text-anchor': 'end' }, tick.toLocaleString('en'))),
    ...xTicks.map(tick => svgElement('text', { x: x(tick), y: height - 8, 'text-anchor': 'middle' }, tick.toLocaleString('en')))
  ]
}

function drawLine ({ slot, points }, { x, y }) {
  const parts = points.slice(1).map(([toX, toY], i) => {
    const [fromX, fromY] = points[i]
    const name = toX - fromX > longestGap ? `line faint series-${slot}` : `line series-${slot}`

    return svgElement('line', { class: name, x1: x(fromX), y1: y(fromY), x2: x(toX), y2: y(toY) })
  })
  const [lastX, lastY] = points.at(-1)

  return [...parts, svgElement('circle', { class: `dot series-${slot}`, cx: x(lastX), cy: y(lastY), r: 4 })]
}

/**
 * Finds the point of a series that is the closest to a time
 * @sig findClosest : ([Number, Number][], Number) -> [Number, Number]
 */
function findClosest (points, time) {
  return points.reduce((best, point) => Math.abs(point[0] - time) < Math.abs(best[0] - time) ? point : best)
}

/**
 * Writes the value at a time, there is none when the server did not answer around then
 * @sig showValue : ([Number, Number][], Number) -> String
 */
function showValue (points, time) {
  const [closest, value] = findClosest(points, time)

  return Math.abs(closest - time) > longestGap / 2 ? '–' : Math.round(value).toLocaleString('en')
}

function tooltipRow ({ label, slot, points }, time) {
  const row = document.createElement('div')
  const key = document.createElement('span')
  const value = document.createElement('strong')

  key.className = `key series-${slot}`
  value.textContent = showValue(points, time)
  row.append(key, value, ` ${label}`)

  return row
}

/**
 * Makes a chart that can be drawn again with new data, and shows the numbers under the pointer
 * @sig makeChart : SVGElement -> Series[] -> undefined
 */
export function makeChart (svg) {
  const tooltip = svg.parentElement.querySelector('.tooltip')
  const crosshair = svgElement('line', { class: 'crosshair', y1: plot.top, y2: plot.bottom, visibility: 'hidden' })
  let shown = []

  svg.addEventListener('pointermove', event => {
    const box = svg.getBoundingClientRect()
    const { x, xTicks } = makeScales(shown)
    const share = ((event.clientX - box.left) / box.width * width - plot.left) / (plot.right - plot.left)
    const time = share * xTicks.at(-1)

    if (shown.length === 0 || share < 0 || share > 1) {
      return
    }

    crosshair.setAttribute('x1', x(time))
    crosshair.setAttribute('x2', x(time))
    crosshair.setAttribute('visibility', 'visible')
    tooltip.replaceChildren(`${time.toFixed(1)} s`, ...shown.map(series => tooltipRow(series, time)))
    tooltip.style.left = `${share * 60 + 10}%`
    tooltip.hidden = false
  })

  svg.addEventListener('pointerleave', () => {
    crosshair.setAttribute('visibility', 'hidden')
    tooltip.hidden = true
  })

  function draw (series) {
    shown = series.filter(({ points }) => points.length > 0)

    const scales = makeScales(shown)

    svg.replaceChildren(...drawAxes(scales), ...shown.flatMap(item => drawLine(item, scales)), crosshair)
  }

  draw([])

  return draw
}
