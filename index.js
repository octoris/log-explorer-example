import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { listen } from 'octoris'
import { makeApp } from './app.js'
import { openDatabase } from './database.js'

const folder = path.join(import.meta.dirname, 'data')

mkdirSync(folder, { recursive: true })

const db = openDatabase(path.join(folder, 'logs.db'))
const { url, close } = await listen({ port: Number(process.env.PORT ?? 3000) }, makeApp(db))

console.log(`Log explorer is running on ${url}`)

async function stop () {
  await close()
  db.close()
}

process.once('SIGINT', stop)
process.once('SIGTERM', stop)
