const puppeteer = require('puppeteer-core')
const API = 'http://localhost:4000'
const APP = 'http://localhost:3000'
const out = require('path').join(__dirname, '..', 'figures')

async function api(method, path, body) {
  await fetch(API + path, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined })
}

async function run(page, search, burst) {
  const input = await page.$('input[placeholder^="Search books"]')
  await page.evaluate((el) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    setter.call(el, '')
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, input)
  await input.type(search)
  const label = burst ? 'Burst' : 'Fetch'
  await page.evaluate((label) => {
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim().startsWith(label))
    b.click()
  }, label)
  await new Promise((r) => setTimeout(r, 150))
  await page.waitForFunction(() => ![...document.querySelectorAll('button')].some((b) => b.textContent.includes('Fetching')), { timeout: 20000 })
  await new Promise((r) => setTimeout(r, 400))
}

;(async () => {
  await api('PUT', '/cache/settings', { ttlMs: 20000, latencyMs: 1500, maxEntries: 20 })
  await api('DELETE', '/cache')
  await api('DELETE', '/cache/stats')
  const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' })
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 })
  await page.goto(APP + '/', { waitUntil: 'networkidle0' })
  await page.waitForSelector('input[placeholder^="Search books"]')
  await run(page, 'patterns')
  await run(page, 'patterns')
  await run(page, 'tolkien')
  await run(page, 'tolkien')
  await run(page, 'tolkien')
  await run(page, 'orwell', true)
  await run(page, 'orwell')
  await run(page, 'austen')
  await run(page, 'austen')
  await run(page, 'patterns')
  await new Promise((r) => setTimeout(r, 1500))
  await page.screenshot({ path: out + '/06-cache-lab.png', fullPage: true })
  const clip = async (title, file) => {
    const box = await page.evaluate((title) => {
      const h = [...document.querySelectorAll('section h2')].find((x) => x.textContent.trim() === title)
      const r = h.closest('section').getBoundingClientRect()
      return { x: r.x, y: r.y + window.scrollY, width: r.width, height: r.height }
    }, title)
    await page.screenshot({ path: out + '/' + file, clip: box })
  }
  await clip('Response times', '09-kohet-e-pergjigjes.png')
  await page.goto(APP + '/books', { waitUntil: 'networkidle0' })
  await page.waitForFunction(() => document.querySelectorAll('tbody tr').length > 0, { timeout: 20000 })
  await page.reload({ waitUntil: 'networkidle0' })
  await page.waitForFunction(() => document.querySelectorAll('tbody tr').length > 0, { timeout: 20000 })
  await page.screenshot({ path: out + '/07-katalogu.png' })
  await browser.close()
})().catch((e) => { console.error(e); process.exit(1) })
