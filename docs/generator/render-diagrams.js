const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')

const COLORS = { HIT: '#4ade80', MISS: '#fbbf24', STORE: '#38bdf8', COALESCED: '#c084fc', EXPIRED: '#a1a1aa', INVALIDATE: '#818cf8', EVICT: '#f87171' }
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

function colorLog(lines) {
  return lines.map((line) => {
    const m = line.match(/^(\S+) cache (\w+) (\S+)(.*)$/)
    if (!m) return esc(line)
    const [, time, type, key, rest] = m
    return `<span style="color:#71717a">${time}</span> INFO  cache <span style="color:${COLORS[type]};font-weight:700">${type.padEnd(9)}</span> ${esc(key)}<span style="color:#a1a1aa">${esc(rest)}</span>`
  }).join('\n')
}

function colorTests(text) {
  const rows = text.split('\n').filter((l) => l.includes('✓') || l.includes('Test Files') || l.includes('Tests '))
  return rows.map((l) => {
    const t = l.replace(/^\s+/, ' ')
    if (t.includes('✓')) {
      const m = t.match(/✓ (\S+) > (.+?) (\d+ms)$/)
      if (!m) return esc(t)
      return `<span style="color:#4ade80"> ✓</span> <span style="color:#a1a1aa">${esc(m[1])}</span> › ${esc(m[2].split(' > ').slice(1).join(' › '))} <span style="color:#71717a">${m[3]}</span>`
    }
    return `<span style="color:#4ade80;font-weight:700">${esc(t)}</span>`
  }).join('\n')
}

;(async () => {
  const all = fs.readFileSync(path.join(__dirname, 'data', 'loglines.txt'), 'utf8').trim().split('\n')
  const pick = [...all.slice(1, 6), '…', ...all.slice(21, 25), '…', ...all.slice(30, 32), ...all.slice(34, 37)]
  const logHtml = pick.map((l) => (l === '…' ? '<span style="color:#52525b">              …</span>' : colorLog([l]))).join('\n')
  const tests = colorTests(fs.readFileSync(path.join(__dirname, 'data', 'tests.txt'), 'utf8'))

  const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' })
  const page = await browser.newPage()
  await page.setViewport({ width: 1500, height: 1000, deviceScaleFactor: 2 })
  await page.goto('file://' + path.join(__dirname, 'diagrams', 'diagrams.html'))
  await page.evaluate((a, b) => window.renderAll(a, b), logHtml, tests)
  const outputs = {
    architecture: '01-arkitektura.png',
    classes: '02-diagrami-i-klasave.png',
    'seq-miss': '03-sekuenca-miss.png',
    'seq-hit': '04-sekuenca-hit-coalescing.png',
    'terminal-logs': '05-log-hit-miss.png',
    'terminal-tests': '08-testet.png',
  }
  for (const [id, file] of Object.entries(outputs)) {
    const el = await page.$('#' + id)
    await el.screenshot({ path: path.join(__dirname, '..', 'figures', file) })
  }
  await browser.close()
})().catch((e) => { console.error(e); process.exit(1) })
