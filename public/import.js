const form = document.querySelector('#import')
const button = form.querySelector('button')
const result = document.querySelector('#result')

/**
 * Sends the file as the whole body, a normal form would put it in between other fields
 * @sig sendLog : File -> Promise String
 */
async function sendLog (file) {
  const response = await fetch('/logs', { method: 'PUT', body: file })
  const { added, skipped, error } = await response.json()

  return error ?? `Added ${added.toLocaleString('en')} requests and skipped ${skipped.toLocaleString('en')} lines.`
}

form.addEventListener('submit', async event => {
  event.preventDefault()
  button.disabled = true
  result.textContent = 'Importing, large files can take a while'

  try {
    result.textContent = await sendLog(form.elements.log.files[0])
  } catch {
    result.textContent = 'Something went wrong, only a part of the file may be added.'
  } finally {
    button.disabled = false
  }
})
