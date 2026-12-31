import { monitorEventLoopDelay } from 'node:perf_hooks'
import { setTimeout } from 'node:timers/promises'

const pause = 250

/**
 * Measures the memory that is really in use, and the longest that everyone had to wait since the last time.
 * Node holds on to memory it does not need anymore, so the total would make every run after a large one look bad
 * @sig measure : Histogram -> { memory : Number, blocked : Number }
 */
function measure (delays) {
  const { heapUsed, external } = process.memoryUsage()

  return { memory: heapUsed + external, blocked: delays.max / 1_000_000 }
}

/**
 * Keeps sending what the server is going through, as events that a browser can listen to.
 * It stops when the user leaves, or when the server wants to stop
 * @sig watchServer : AbortSignal | undefined -> AsyncIterator String
 */
export async function * watchServer (signal) {
  const delays = monitorEventLoopDelay({ resolution: 5 })

  delays.enable()

  try {
    while (!signal?.aborted) {
      yield `data: ${JSON.stringify(measure(delays))}\n\n`
      delays.reset()

      // Stopping early is not an error here, the loop ends by itself
      await setTimeout(pause, undefined, { signal }).catch(() => {})
    }
  } finally {
    delays.disable()
  }
}
