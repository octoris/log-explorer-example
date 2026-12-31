import { cpus } from 'node:os'
import { Readable } from 'node:stream'
import { GET, POST, group, json, send, withHeaders } from 'octoris'
import { versions } from '../exports/versions.js'
import { benchmarkPage } from '../pages/benchmark.js'
import { countRequests } from '../requests/requests.js'
import { fill } from './fill.js'
import { watchServer } from './live.js'

/**
 * The page that shows what an export costs while it runs. The browser does the downloads,
 * so everything goes through the same routes as for any other visitor
 * @sig benchmarkRoutes : (Database, { signal : AbortSignal, fillCount : Number }) -> Route[]
 */
export function benchmarkRoutes (db, { signal, fillCount = 1_000_000 }) {
  function showBenchmark () {
    return send(200, benchmarkPage({
      total: countRequests(db),
      fillCount,
      names: Object.keys(versions),
      computer: `Node.js ${process.versions.node} on ${cpus()[0]?.model ?? 'an unknown processor'}`
    }))
  }

  function showLive () {
    return withHeaders({
      'content-type': 'text/event-stream',
      'cache-control': 'no-store'
    }, send(200, Readable.from(watchServer(signal))))
  }

  // Without this, a run would also pay for what the one before it left behind
  function clearMemory () {
    globalThis.gc?.()

    return send(204, '')
  }

  async function addFakes () {
    if (countRequests(db) > 0) {
      return json(409, { error: 'There are requests in the database already' })
    }

    await fill(db, fillCount)

    return json(201, { added: fillCount })
  }

  return group('/benchmark', [
    GET('/', showBenchmark),
    GET('/live', showLive),
    POST('/clear', clearMemory),
    POST('/fill', addFakes)
  ])
}
