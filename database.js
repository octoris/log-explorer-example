import { DatabaseSync } from 'node:sqlite'

const schema = `
  CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY,
    at INTEGER NOT NULL,
    address TEXT NOT NULL,
    method TEXT NOT NULL,
    path TEXT NOT NULL,
    status INTEGER NOT NULL,
    bytes INTEGER NOT NULL,
    referrer TEXT NOT NULL,
    agent TEXT NOT NULL
  ) STRICT;

  CREATE INDEX IF NOT EXISTS requests_by_time ON requests (at);
  CREATE INDEX IF NOT EXISTS requests_by_status ON requests (status, at);
`

/**
 * Opens the database and makes the table. Tests use ':memory:', so each one starts empty
 * @sig openDatabase : String -> Database
 */
export function openDatabase (file) {
  const db = new DatabaseSync(file)

  // Lets one connection read while another one writes, which a large import needs
  db.exec('PRAGMA journal_mode = WAL')
  db.exec(schema)

  return db
}
