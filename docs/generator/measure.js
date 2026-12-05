const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')

const API = process.env.API_URL ?? 'http://localhost:4000'
const DATA = path.join(__dirname, 'data')
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function call(method, route, body) {
  const response = await fetch(API + route, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await response.text()
  return { status: response.status, body: text ? JSON.parse(text) : undefined }
}

async function timed(route) {
  const startedAt = performance.now()
  const { status } = await call('GET', route)
  return { status, ms: performance.now() - startedAt }
}

async function latestEventId() {
  const { body } = await call('GET', '/events?limit=1')
  return body[0]?.id ?? 0
}

async function phase(name, phases, task) {
  const afterId = await latestEventId()
  const result = await task()
  phases.push({ name, afterId, untilId: await latestEventId() })
  return result
}

const booksRoute = (search) => `/books?search=${encodeURIComponent(search)}&page=1&pageSize=10`
const openLibraryRoute = (search) => `/openlibrary/search?q=${encodeURIComponent(search)}&page=1`

;(async () => {
  const phases = []
  await call('PUT', '/sources/books/settings', { ttlMs: 30000, maxEntries: 50, staleWhileRevalidateMs: 0, evictionPolicy: 'lru', latencyMs: 1500 })
  await call('PUT', '/sources/openlibrary/settings', { ttlMs: 60000, maxEntries: 50, staleWhileRevalidateMs: 0, evictionPolicy: 'lru', requestsPerSecond: 3, burst: 5 })
  for (const source of ['books', 'openlibrary']) {
    await call('DELETE', `/sources/${source}/cache`)
    await call('DELETE', `/sources/${source}/stats`)
  }

  const books = await phase('books', phases, async () => {
    const rows = []
    for (const search of ['patterns', 'tolkien', 'orwell', 'austen', 'dostoevsky']) {
      rows.push({ search, miss: (await timed(booksRoute(search))).ms, hit1: (await timed(booksRoute(search))).ms, hit2: (await timed(booksRoute(search))).ms })
    }
    return rows
  })

  const openLibrary = await phase('openlibrary', phases, async () => {
    const rows = []
    for (const search of ['tolkien', 'dune', 'clean code']) {
      const miss = await timed(openLibraryRoute(search))
      rows.push({ search, status: miss.status, miss: miss.ms, hit: (await timed(openLibraryRoute(search))).ms })
    }
    return rows
  })

  const burst = await phase('burst', phases, async () => {
    const startedAt = performance.now()
    const statuses = await Promise.all(Array.from({ length: 10 }, () => timed(openLibraryRoute('design patterns'))))
    return { totalMs: performance.now() - startedAt, statuses: statuses.map((item) => item.status) }
  })

  const staleWhileRevalidate = await phase('swr', phases, async () => {
    await call('PUT', '/sources/books/settings', { ttlMs: 2000, staleWhileRevalidateMs: 20000 })
    const miss = await timed(booksRoute('huxley'))
    await wait(2500)
    const stale = await timed(booksRoute('huxley'))
    await wait(2500)
    const refreshed = await timed(booksRoute('huxley'))
    return { miss: miss.ms, stale: stale.ms, refreshed: refreshed.ms }
  })

  await phase('fifo', phases, async () => {
    await call('DELETE', '/sources/books/cache')
    await call('PUT', '/sources/books/settings', { ttlMs: 30000, staleWhileRevalidateMs: 0, maxEntries: 2, evictionPolicy: 'fifo' })
    for (const search of ['tolkien', 'orwell', 'tolkien', 'austen']) await timed(booksRoute(search))
  })

  const throttling = await phase('throttle', phases, async () => {
    await call('PUT', '/sources/openlibrary/settings', { requestsPerSecond: 1, burst: 1 })
    await wait(1100)
    const results = await Promise.all(['shelley', 'bradbury', 'huxley'].map((search) => timed(openLibraryRoute(search))))
    await call('PUT', '/sources/openlibrary/settings', { requestsPerSecond: 3, burst: 5 })
    return results.map((item) => item.status)
  })

  await call('PUT', '/sources/books/settings', { ttlMs: 30000, maxEntries: 50, staleWhileRevalidateMs: 0, evictionPolicy: 'lru', latencyMs: 1500 })
  const config = { requests: 100, concurrency: 10, uniqueQueries: 10, distribution: 'zipf', seed: 42 }
  const benchmark = {
    config,
    proxy: (await call('POST', '/benchmark', { mode: 'proxy', ...config })).body,
    direct: (await call('POST', '/benchmark', { mode: 'direct', ...config })).body,
  }

  const events = (await call('GET', '/events?limit=500')).body
  fs.writeFileSync(path.join(DATA, 'events.json'), JSON.stringify({ phases, events }, null, 1))
  fs.writeFileSync(path.join(DATA, 'measurements.json'), JSON.stringify({ books, openLibrary, burst, staleWhileRevalidate, throttling, benchmark }, null, 1))

  const tests = execSync('npx vitest run', { cwd: path.join(__dirname, '..', '..', 'backend'), env: { ...process.env, FORCE_COLOR: '0' } }).toString()
  fs.writeFileSync(path.join(DATA, 'tests.txt'), tests)
  console.log(JSON.stringify({ openLibrary, burst, staleWhileRevalidate, throttling, proxy: benchmark.proxy.durationMs, direct: benchmark.direct.durationMs }, null, 1))
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
