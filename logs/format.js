/**
 * Writes a time the way web servers do, like 31/Dec/2026:23:59:59 +0000
 * @sig formatTime : Number -> String
 */
function formatTime (at) {
  // Gives something like: Thu, 31 Dec 2026 23:59:59 GMT
  const [, day, month, year, time] = new Date(at).toUTCString().split(' ')

  return `${day}/${month}/${year}:${time} +0000`
}

/**
 * Writes a request as one line in the "combined" format, which nginx and Apache both use
 * @sig formatLine : LoggedRequest -> String
 */
export function formatLine ({ at, address, method, path, status, bytes, referrer, agent }) {
  return `${address} - - [${formatTime(at)}] "${method} ${path} HTTP/1.1" ${status} ${bytes} "${referrer}" "${agent}"`
}
