import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { listen } from 'octoris'
import { makeApp } from './app.js'
import { openDatabase } from './database.js'

const folder = path.join(import.meta.dirname, 'data')

mkdirSync(folder, { recursive: true })

const db = openDatabase(path.join(folder, 'logs.db'))
const stopping = new AbortController()
const fillCount = Number(process.env.FAKE_REQUESTS ?? 1_000_000)
const app = makeApp(db, { signal: stopping.signal, fillCount })
const { url, close } = await listen({ port: Number(process.env.PORT ?? 3000) }, app)

console.log(`Log explorer is running on ${url}`)

async function stop () {
  stopping.abort()
  await close()
  db.close()
}

process.once('SIGINT', stop)
process.once('SIGTERM', stop)
