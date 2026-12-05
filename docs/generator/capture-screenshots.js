const puppeteer = require('puppeteer-core')
const path = require('path')

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const APP = process.env.APP_URL ?? 'http://localhost:3000'
const FIGURES = path.join(__dirname, '..', 'figures')
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function clickButton(page, text) {
  await page.evaluate((label) => {
    const button = [...document.querySelectorAll('button')].find((candidate) => candidate.textContent.trim().startsWith(label))
    if (!button) throw new Error(`Button not found: ${label}`)
    button.click()
  }, text)
}

async function typeInto(page, selector, value) {
  const input = await page.$(selector)
  await page.evaluate((element) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    setter.call(element, '')
    element.dispatchEvent(new Event('input', { bubbles: true }))
  }, input)
  await input.type(value)
}

async function waitUntilIdle(page) {
  await wait(200)
  await page.waitForFunction(() => ![...document.querySelectorAll('button')].some((button) => button.textContent.includes('Fetching')), { timeout: 60000 })
  await wait(300)
}

async function open(page, route, ready) {
  await page.goto(APP + route, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(ready, { timeout: 120000 })
  await wait(1000)
}

async function capture(page, file, stopBeforeTitle) {
  const clip = await page.evaluate((title) => {
    const main = document.querySelector('main').getBoundingClientRect()
    let bottom = main.bottom
    if (title) {
      const heading = [...document.querySelectorAll('main h2')].find((element) => element.textContent.trim() === title)
      if (heading) bottom = heading.closest('section').getBoundingClientRect().top - 8
    }
    return { x: main.x, y: main.y + window.scrollY, width: main.width, height: bottom - main.y }
  }, stopBeforeTitle)
  await page.screenshot({ path: path.join(FIGURES, file), clip })
}

;(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new' })
  const page = await browser.newPage()
  await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 2 })
  await page.goto(APP + '/', { waitUntil: 'domcontentloaded' })
  await page.evaluate(() => localStorage.setItem('theme', 'light'))

  await open(page, '/lab', () => !!document.querySelector('input[placeholder^="Search the catalogue"]'))
  for (const term of ['patterns', 'patterns', 'tolkien', 'tolkien']) {
    await typeInto(page, 'input[placeholder^="Search the catalogue"]', term)
    await clickButton(page, 'Fetch')
    await waitUntilIdle(page)
  }
  await typeInto(page, 'input[placeholder^="Search the catalogue"]', 'orwell')
  await clickButton(page, 'Burst')
  await waitUntilIdle(page)
  await wait(1200)
  await capture(page, '09-cache-lab.png', 'Event log')

  await open(page, '/', () => document.querySelectorAll('main tbody tr').length > 0)
  await capture(page, '08-dashboard.png')

  await open(page, '/chain', () => document.body.innerText.includes('Requests sent'))
  await capture(page, '10-proxy-chain.png')

  await open(page, '/openlibrary', () => document.querySelectorAll('a[href*="openlibrary.org/works"]').length > 0)
  await page.evaluate(() => { document.querySelectorAll('main .grid > a').forEach((card, index) => { if (index >= 6) card.remove() }) })
  await wait(300)
  await capture(page, '12-open-library.png')

  await open(page, '/benchmark', () => document.body.innerText.includes('Compare both'))
  await clickButton(page, 'Compare both')
  await page.waitForFunction(() => document.body.innerText.includes('Faster on average'), { timeout: 180000 })
  await wait(800)
  await capture(page, '11-benchmark.png')

  await open(page, '/settings', () => document.body.innerText.includes('Time to live'))
  await capture(page, '13-settings.png')

  await browser.close()
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
