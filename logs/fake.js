const firstRequest = Date.UTC(2026, 0, 1)

// These addresses are reserved for examples, so they never belong to a real person
const networks = ['192.0.2', '198.51.100', '203.0.113']

const agents = [
  'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1',
  'curl/8.15.0',
  'ExampleBot/1.0 (+https://example.com/bot)'
]

const referrers = ['-', '-', 'https://example.com/', 'https://search.example.com/']

// More of the same makes something happen more often, most visitors only look around
const visits = [
  { method: 'GET', path: () => '/', statuses: [200, 200, 200, 304] },
  { method: 'GET', path: () => '/style.css', statuses: [200, 304, 304] },
  { method: 'GET', path: pick => `/products/${pick(5000)}`, statuses: [200, 200, 200, 200, 200, 200, 200, 200, 404] },
  { method: 'GET', path: pick => `/products/${pick(5000)}`, statuses: [200] },
  { method: 'GET', path: pick => `/search?q=item-${pick(900)}`, statuses: [200, 200, 200, 200, 200, 200, 200, 200, 200, 500] },
  { method: 'POST', path: () => '/login', statuses: [302, 302, 302, 401] },
  { method: 'POST', path: () => '/cart', statuses: [201, 201, 201, 201, 400, 500] },
  { method: 'GET', path: () => '/wp-login.php', statuses: [404] }
]

/**
 * Makes a function that picks a whole number below a maximum. The same seed always gives
 * the same numbers, so two runs can be compared with each other
 * @sig makePick : Number -> Number -> Number
 */
function makePick (seed) {
  let state = seed

  return max => {
    state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff

    return Math.floor(state / 0x80000000 * max)
  }
}

/**
 * Makes up requests to a small shop, from old to new. They are made one by one, so there can be millions
 * @sig fakeRequests : (Number, Number) -> Iterator LoggedRequest
 */
export function * fakeRequests (count, seed = 1) {
  const pick = makePick(seed)
  let at = firstRequest

  function pickFrom (list) {
    return list[pick(list.length)]
  }

  for (let i = 0; i < count; i++) {
    const { method, path, statuses } = pickFrom(visits)
    const status = pickFrom(statuses)

    // Logs only have whole seconds, and more than one request can be in the same one
    at += pick(4) * 1000

    yield {
      at,
      address: `${pickFrom(networks)}.${pick(254) + 1}`,
      method,
      path: path(pick),
      status,
      bytes: status === 304 ? 0 : 200 + pick(50_000),
      referrer: pickFrom(referrers),
      agent: pickFrom(agents)
    }
  }
}
