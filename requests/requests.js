/**
 * The requests from the logs in the database.
 *
 * LoggedRequest :
 *   { at : Number
 *   , address : String
 *   , method : String
 *   , path : String
 *   , status : Number
 *   , bytes : Number
 *   , referrer : String
 *   , agent : String
 *   }
 */

const insert = `
  INSERT INTO requests (at, address, method, path, status, bytes, referrer, agent)
  VALUES (:at, :address, :method, :path, :status, :bytes, :referrer, :agent)
`

/**
 * Adds a list of requests, all of them or none when something goes wrong.
 * Doing many at once is a lot faster than one by one
 * @sig addRequests : (Database, LoggedRequest[]) -> undefined
 */
export function addRequests (db, requests) {
  const statement = db.prepare(insert)

  db.exec('BEGIN')

  try {
    requests.forEach(request => statement.run(request))
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')

    throw error
  }
}

/**
 * Counts all requests
 * @sig countRequests : Database -> Number
 */
export function countRequests (db) {
  return db.prepare('SELECT count(*) AS total FROM requests').get().total
}
