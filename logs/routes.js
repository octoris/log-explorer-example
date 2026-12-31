import { PUT, json } from 'octoris'
import { importLog } from './import.js'

/**
 * The routes for adding logs
 * @sig logRoutes : Database -> Route[]
 */
export function logRoutes (db) {
  // The file is the whole body, so it can go from the request into the database without a stop in between
  async function addLog ({ raw }) {
    try {
      return json(201, await importLog(db, raw))
    } catch (error) {
      if (error.code === 'LINE_TOO_LONG') {
        return json(400, { error: error.message })
      }

      throw error
    }
  }

  return [
    PUT('/logs', addLog)
  ]
}
