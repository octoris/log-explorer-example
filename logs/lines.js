const maxLength = 65_536

/**
 * Splits a stream into lines. It gives them in groups, one for every piece that comes in,
 * because waiting for each line by itself is slow
 * @sig readLines : AsyncIterator Uint8Array -> AsyncIterator String[]
 */
export async function * readLines (source) {
  // Remembers half a character when a piece ends in the middle of one
  const decoder = new TextDecoder()
  let rest = ''

  for await (const piece of source) {
    const lines = (rest + decoder.decode(piece, { stream: true })).split('\n')

    rest = lines.pop()

    // Without this, a file that has no lines at all would end up in memory
    if (rest.length > maxLength) {
      throw Object.assign(new Error('A line in this file is too long'), { code: 'LINE_TOO_LONG' })
    }

    yield lines
  }

  yield [rest + decoder.decode()]
}
