// Captures real app screenshots for the Client Management & Control brief.
// Requires the dev server running on http://localhost:3000 and Playwright's
// chromium installed. Run: node scripts/capture_screenshots.js
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const BASE = process.env.SHOT_BASE || 'http://localhost:3000'
const OUT = path.join(__dirname, 'screenshots')
fs.mkdirSync(OUT, { recursive: true })

const ADMIN_EMAIL = 'admin@youroffice.com'
const ADMIN_PASS = 'admin123'

async function settle(page, ms = 1200) {
  try { await page.waitForLoadState('networkidle', { timeout: 8000 }) } catch {}
  await page.waitForTimeout(ms)
}

async function shot(page, url, file, { full = true, wait = 1200 } = {}) {
  try {
    await page.goto(BASE + url, { waitUntil: 'domcontentloaded', timeout: 30000 })
    await settle(page, wait)
    const out = path.join(OUT, file)
    await page.screenshot({ path: out, fullPage: full })
    console.log('SHOT', url, '->', file, '(', page.url(), ')')
  } catch (e) {
    console.log('FAIL', url, '-', e.message)
  }
}

;(async () => {
  const browser = await chromium.launch({ headless: true })
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  })
  const page = await ctx.newPage()

  // ---- Public pages (no auth) ----
  await shot(page, '/signup', '01_signup.png', { full: true })
  await shot(page, '/pricing', '02_pricing_plans.png', { full: true })
  await shot(page, '/portal/login', '03_portal_login.png', { full: true })

  // ---- Log in as the seeded admin ----
  let loggedIn = false
  try {
    await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded', timeout: 30000 })
    await settle(page, 800)
    await page.fill('input[type="email"]', ADMIN_EMAIL)
    await page.fill('input[type="password"]', ADMIN_PASS)
    await Promise.all([
      page.waitForURL(/dashboard|admin|app/, { timeout: 20000 }).catch(() => {}),
      page.click('button[type="submit"]'),
    ])
    await settle(page, 1500)
    loggedIn = /dashboard|admin|app|billing/.test(page.url())
    console.log('LOGIN', loggedIn ? 'OK' : 'maybe-failed', '->', page.url())
  } catch (e) {
    console.log('LOGIN FAIL', e.message)
  }

  // ---- Authenticated pages ----
  await shot(page, '/admin/dashboard', '04_admin_dashboard.png', { full: false, wait: 2000 })
  await shot(page, '/billing', '05_billing_plans.png', { full: true, wait: 1500 })
  await shot(page, '/onboarding', '06_onboarding.png', { full: true, wait: 1500 })

  await browser.close()
  console.log('DONE. Files in', OUT)
})()
