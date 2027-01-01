const columns = ['at', 'address', 'method', 'path', 'status', 'bytes', 'referrer', 'agent']

/**
 * The first line of the file
 */
export const header = `${columns.join(',')}\n`

/**
 * Writes one cell. Spreadsheets run text that starts like a formula, and anyone can put that in a log
 * @sig toCell : String | Number -> String
 */
function toCell (value) {
  if (typeof value === 'number') {
    return String(value)
  }

  // A - by itself is how logs write that something is empty
  const safe = /^[=+@\t\r-]./s.test(value) ? `'${value}` : value

  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

/**
 * Writes one request as a line of a csv file
 * @sig toLine : LoggedRequest -> String
 */
export function toLine (request) {
  return columns
    .map(name => toCell(name === 'at' ? new Date(request.at).toISOString() : request[name]))
    .join(',') + '\n'
}

/**
 * Writes requests as lines of a csv file
 * @sig toLines : LoggedRequest[] -> String
 */
export function toLines (requests) {
  return requests.map(toLine).join('')
}
