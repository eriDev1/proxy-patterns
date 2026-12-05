const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const DATA = path.join(__dirname, 'data')
const FIGURES = path.join(__dirname, '..', 'figures')
const COLORS = { HIT: '#4ade80', MISS: '#fbbf24', STORE: '#38bdf8', COALESCED: '#c084fc', EXPIRED: '#a1a1aa', INVALIDATE: '#818cf8', EVICT: '#f87171', STALE: '#67e8f9', REFRESH: '#67e8f9', THROTTLED: '#f87171', ERROR: '#f87171' }
const PICKS = {
  books: (events) => events.slice(0, 4),
  openlibrary: (events) => events.slice(0, 3),
  burst: (events) => [...events.slice(0, 4), events[events.length - 1]],
  swr: (events) => events,
  fifo: (events) => events.filter((event, index) => event.type === 'EVICT' || events[index + 1]?.type === 'EVICT'),
  throttle: (events) => events.filter((event) => ['THROTTLED', 'ERROR'].includes(event.type)).slice(0, 4),
}

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const stripAnsi = (text) => text.replace(/\u001b\[[0-9;]*m/g, '')

function time(at) {
  const date = new Date(at)
  return `${date.toTimeString().slice(0, 8)}.${String(date.getMilliseconds()).padStart(3, '0')}`
}

function logLine(event) {
  const duration = event.durationMs === undefined ? '' : ` (${event.durationMs.toFixed(1)} ms)`
  return `<span style="color:#71717a">${time(event.at)}</span> INFO  cache <span style="color:${COLORS[event.type]};font-weight:700">${event.type.padEnd(10)}</span>${escape(event.key)}<span style="color:#a1a1aa">${duration}</span>`
}

function buildLog() {
  const { phases, events } = JSON.parse(fs.readFileSync(path.join(DATA, 'events.json'), 'utf8'))
  const chronological = [...events].reverse()
  const separator = '<span style="color:#52525b">               …</span>'
  return phases
    .map((phase) => PICKS[phase.name](chronological.filter((event) => event.id > phase.afterId && event.id <= phase.untilId)).map(logLine).join('\n'))
    .join(`\n${separator}\n`)
}

function buildTests() {
  return stripAnsi(fs.readFileSync(path.join(DATA, 'tests.txt'), 'utf8'))
    .split('\n')
    .filter((line) => line.includes('✓') || line.includes('Test Files') || line.includes('Tests '))
    .map((line) => {
      const file = line.match(/✓ (\S+) \((\d+ tests?)\)\s*(\d+ms)?/)
      if (file) return `<span style="color:#4ade80"> ✓</span> ${escape(file[1])} <span style="color:#a1a1aa">(${file[2]})</span>`
      return `<span style="color:#4ade80;font-weight:700">${escape(line.trim())}</span>`
    })
    .join('\n')
}

;(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new' })
  const page = await browser.newPage()
  await page.setViewport({ width: 1500, height: 1000, deviceScaleFactor: 2 })
  await page.goto('file://' + path.join(__dirname, 'diagrams', 'diagrams.html'))
  await page.evaluate((logs, tests) => window.renderAll(logs, tests), buildLog(), buildTests())
  const outputs = {
    architecture: '01-arkitektura.png',
    hierarchy: '02-hierarkia-idatafetcher.png',
    classes: '03-diagrami-i-klasave.png',
    'seq-miss': '04-sekuenca-miss.png',
    'seq-hit': '05-sekuenca-hit-coalescing.png',
    'terminal-logs': '06-log-ngjarjet.png',
    'terminal-tests': '07-testet.png',
  }
  for (const [id, file] of Object.entries(outputs)) {
    const element = await page.$('#' + id)
    await element.screenshot({ path: path.join(FIGURES, file) })
  }
  await browser.close()
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
