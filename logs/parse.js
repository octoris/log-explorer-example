const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// Every part can only match in one way, so a strange line can not make this slow.
// The referrer and agent are optional, because the older "common" format does not have them
const linePattern = /^(\S+) \S+ \S+ \[([^\]]+)\] "([^" ]+) ([^" ]+)(?: [^"]*)?" (\d{3}) (\d+|-)(?: "((?:[^"\\]|\\.)*)" "((?:[^"\\]|\\.)*)")?$/
const timePattern = /^(\d{2})\/([A-Z][a-z]{2})\/(\d{4}):(\d{2}):(\d{2}):(\d{2}) ([+-])(\d{2})(\d{2})$/

/**
 * Reads a time like 31/Dec/2026:23:59:59 +0000, gives back undefined when it is not one
 * @sig parseTime : String -> Number | undefined
 */
function parseTime (text) {
  const [, day, name, year, hour, minute, second, sign, offsetHours, offsetMinutes] = timePattern.exec(text) ?? []
  const month = months.indexOf(name)

  if (month === -1) {
    return undefined
  }

  const offset = (Number(offsetHours) * 60 + Number(offsetMinutes)) * 60_000

  return Date.UTC(year, month, day, hour, minute, second) - (sign === '+' ? offset : -offset)
}

/**
 * Reads one line of a log, gives back undefined when it has another format
 * @sig parseLine : String -> LoggedRequest | undefined
 */
export function parseLine (line) {
  const [, address, time, method, path, status, bytes, referrer = '-', agent = '-'] = linePattern.exec(line) ?? []
  const at = time && parseTime(time)

  // Servers write - when they did not send a body
  return at === undefined
    ? undefined
    : { at, address, method, path, status: Number(status), bytes: bytes === '-' ? 0 : Number(bytes), referrer, agent }
}
