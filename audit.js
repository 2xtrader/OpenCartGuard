import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

export function validate(config) {
  const valid = value => typeof value === 'string' && value.trim().length > 0
  if (!valid(config?.price) || !valid(config.image) ||
      !Array.isArray(config.variants) || !config.variants.length ||
      !config.variants.every(v => valid(v?.click) && valid(v.price) && valid(v.image))) {
    throw new Error('Expected price and image selectors plus variants with click, price and image strings')
  }
}

// Read both values together so a partial update cannot pass.
function inspect({ price, image, expected }) {
  const prices = document.querySelectorAll(price)
  const images = document.querySelectorAll(image)
  const visible = el => el?.checkVisibility({ opacityProperty: true, visibilityProperty: true })
  const photo = images[0]
  const actual = prices.length === 1 && visible(prices[0]) ? prices[0].innerText.trim() : null
  const src = photo?.currentSrc || photo?.src
  const file = src && URL.canParse(src) ? new URL(src).pathname.split('/').pop() : null
  const issues = []
  if (actual !== expected.price) issues.push('price')
  if (images.length !== 1 || !visible(photo) || !photo.complete || !photo.naturalWidth ||
      file !== expected.image) issues.push('image')
  const overflow = document.documentElement.scrollWidth - innerWidth
  if (overflow > 1) issues.push('overflow')
  return { actual, file, overflow, issues }
}

export async function audit(url, config, { output, timeout = 3000 } = {}) {
  validate(config)
  const browser = await chromium.launch({ channel: process.env.OCG_CHANNEL || undefined })
  const results = []
  try {
    if (output) await mkdir(output, { recursive: true })
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } })
      const response = await page.goto(url, { waitUntil: 'domcontentloaded' })
      if (response && !response.ok()) throw new Error('HTTP ' + response.status())
      for (const [index, expected] of config.variants.entries()) {
        const args = { price: config.price, image: config.image, expected }
        let state
        try {
          await page.locator(expected.click).click({ timeout })
        } catch (error) {
          if (error.name !== 'TimeoutError') throw error
          state = { issues: ['control'] }
        }
        const deadline = Date.now() + timeout
        while (!state) {
          const sample = await page.evaluate(inspect, args)
          if (!sample.issues.length || Date.now() >= deadline) state = sample
          else await new Promise(resolve => setTimeout(resolve, 100))
        }
        if (output && state.issues.length) {
          state.screenshot = width + '-' + (index + 1) + '.png'
          await page.screenshot({ path: join(output, state.screenshot) })
        }
        results.push({ width, expected, ...state })
      }
      await page.close()
    }
    return results
  } finally {
    await browser.close()
  }
}

