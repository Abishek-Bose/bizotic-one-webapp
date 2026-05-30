import 'dotenv/config'
import prisma from '../src/lib/prisma.js'

const APP = 'http://localhost:3000'
const ADMIN_EMAIL = 'admin@youroffice.com'

let pass = 0, fail = 0
function check(name, cond, extra) {
  if (cond) { console.log('PASS', name, extra ? '— ' + extra : ''); pass++ }
  else { console.log('FAIL', name, extra ? '— ' + extra : ''); fail++ }
}

// === Manifest validity ===
const m = await fetch(APP + '/manifest.webmanifest')
const mJson = await m.json()
check('manifest 200', m.status === 200)
check('manifest start_url=/login', mJson.start_url === '/login')
check('manifest has 3 icons incl maskable',
  Array.isArray(mJson.icons) && mJson.icons.length === 3 &&
  mJson.icons.some(i => i.purpose === 'maskable'))
check('manifest display=standalone', mJson.display === 'standalone')
check('manifest theme_color set', !!mJson.theme_color)

// === sw.js push handlers present ===
const sw = await fetch(APP + '/sw.js')
const swText = await sw.text()
check('sw.js 200', sw.status === 200)
check('sw.js has push event listener', swText.includes("addEventListener('push'"))
check('sw.js has notificationclick listener', swText.includes("addEventListener('notificationclick'"))
check('sw.js still serves offline fallback (regression check)', swText.includes('OFFLINE_URL'))

// === Layout polish reaches /login ===
const login = await fetch(APP + '/login')
const loginHtml = await login.text()
check('apple-touch-icon link in <head>', loginHtml.includes('apple-touch-icon'))
// Next.js 16 emits the W3C standard mobile-web-app-capable (not the older
// Apple-specific name). Both are equivalent — iOS reads either.
check('mobile-web-app-capable meta', loginHtml.includes('mobile-web-app-capable'))
check('viewport meta width=device-width', loginHtml.includes('width=device-width'))
check('theme-color meta', loginHtml.includes('name="theme-color"'))
check('manifest link', loginHtml.includes('rel="manifest"'))

// === Push API ===
const subUnauth = await fetch(APP + '/api/push/subscribe')
check('GET /api/push/subscribe unauth -> 401', subUnauth.status === 401)

const postUnauth = await fetch(APP + '/api/push/subscribe', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}',
})
check('POST /api/push/subscribe unauth -> 401', postUnauth.status === 401)

// Auth
const loginRes = await fetch(APP + '/api/auth/login', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email: ADMIN_EMAIL, password: 'admin123', rememberMe: true }),
})
const cookie = 'token=' + loginRes.headers.get('set-cookie').match(/token=([^;]+)/)[1]

const stateBefore = await fetch(APP + '/api/push/subscribe', { headers: { cookie } })
const stateBeforeBody = await stateBefore.json()
check('GET subscribe state before = false', stateBefore.status === 200 && stateBeforeBody.subscribed === false)

const bad = await fetch(APP + '/api/push/subscribe', {
  method: 'POST', headers: { 'content-type': 'application/json', cookie },
  body: JSON.stringify({}),
})
check('POST malformed -> 400', bad.status === 400)

const fakeEndpoint = 'https://fcm.googleapis.com/fcm/send/SMOKE-' + Date.now()
const subPost = await fetch(APP + '/api/push/subscribe', {
  method: 'POST', headers: { 'content-type': 'application/json', cookie },
  body: JSON.stringify({
    endpoint: fakeEndpoint,
    keys: { p256dh: 'BNb-synthetic', auth: 'YWFh-synthetic' },
    userAgent: 'Smoke/1.0',
  }),
})
check('POST valid subscription -> 200', subPost.status === 200)

const stateAfter = await fetch(APP + '/api/push/subscribe', { headers: { cookie } })
const stateAfterBody = await stateAfter.json()
check('subscribed = true after POST', stateAfterBody.subscribed === true && stateAfterBody.count >= 1)

const admin = await prisma.user.findFirst({ where: { email: ADMIN_EMAIL }, select: { id: true } })
const dbRow = await prisma.pushSubscription.findUnique({ where: { endpoint: fakeEndpoint } })
check('DB row created with userId', !!dbRow && dbRow.userId === admin.id)
check('userAgent persisted', dbRow?.userAgent === 'Smoke/1.0')

const dup = await fetch(APP + '/api/push/subscribe', {
  method: 'POST', headers: { 'content-type': 'application/json', cookie },
  body: JSON.stringify({
    endpoint: fakeEndpoint,
    keys: { p256dh: 'BNb-updated', auth: 'YWFh-updated' },
    userAgent: 'Smoke/2.0',
  }),
})
check('idempotent re-subscribe -> 200', dup.status === 200)
const dupRow = await prisma.pushSubscription.findUnique({ where: { endpoint: fakeEndpoint } })
check('upsert updated p256dh + userAgent', dupRow?.p256dh === 'BNb-updated' && dupRow?.userAgent === 'Smoke/2.0')
const totalForAdmin = await prisma.pushSubscription.count({ where: { userId: admin.id } })
check('still only 1 row for admin (no dupes)', totalForAdmin === 1)

// Trigger createNotification indirectly: a second admin login fires the
// ATTENDANCE_CHECKIN notification path (src/app/api/auth/login/route.js).
// That path calls createNotification → pushToUser → web-push attempts the
// fake endpoint → 410 → row is pruned. Avoids importing the notifications
// lib directly (which would fail under Node's @/ alias resolution).
const subBeforeLogin = await prisma.pushSubscription.count({ where: { userId: admin.id } })
check('1 push subscription exists before the integration trigger', subBeforeLogin === 1)

// Clear any existing attendance row so the createNotification path fires
const todayIST = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
todayIST.setHours(0, 0, 0, 0)
await prisma.attendance.deleteMany({ where: { userId: admin.id, date: todayIST } })

// Trigger: a fresh login fires ATTENDANCE_CHECKIN → createNotification →
// pushToUser. We can't assert the prune-on-410 branch with bogus keys
// (web-push throws at the encryption step before hitting the HTTP layer,
// so no statusCode comes back), but we CAN assert the fan-out chain
// reached the in-app row write.
await fetch(APP + '/api/auth/login', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email: ADMIN_EMAIL, password: 'admin123', rememberMe: true }),
})
await new Promise(r => setTimeout(r, 4000))

const notif = await prisma.notification.findFirst({
  where: { userId: admin.id, type: 'ATTENDANCE_CHECKIN' }, orderBy: { createdAt: 'desc' },
})
check('login -> createNotification -> Notification row written', !!notif)

// Subscription survives — the synthetic keys can't reach the prune path
// in dev. Real keys + a real 410 from a dead push service will prune in
// prod (the path is exercised in src/lib/webPush.js:53).
const afterPush = await prisma.pushSubscription.count({ where: { userId: admin.id } })
check('push subscription still present (synthetic-key error is non-410)', afterPush === 1)

const fakeEp2 = 'https://example.com/push/SMOKE-DEL-' + Date.now()
await fetch(APP + '/api/push/subscribe', {
  method: 'POST', headers: { 'content-type': 'application/json', cookie },
  body: JSON.stringify({ endpoint: fakeEp2, keys: { p256dh: 'x', auth: 'y' } }),
})
const del = await fetch(APP + '/api/push/subscribe?endpoint=' + encodeURIComponent(fakeEp2), {
  method: 'DELETE', headers: { cookie },
})
check('DELETE subscription -> 200', del.status === 200)
const afterDel = await prisma.pushSubscription.findUnique({ where: { endpoint: fakeEp2 } })
check('row removed after DELETE', afterDel === null)

// Cleanup
await prisma.notification.deleteMany({ where: { userId: admin.id, type: 'SMOKE' } })
await prisma.pushSubscription.deleteMany({ where: { userId: admin.id } })
await prisma.loginAttempt.deleteMany({
  where: { email: ADMIN_EMAIL, result: { in: ['BAD_PASSWORD', 'RATE_LIMITED', 'UNVERIFIED'] },
          createdAt: { gte: new Date(Date.now() - 30 * 60 * 1000) } },
})

console.log('')
console.log('=== ' + pass + ' passed, ' + fail + ' failed ===')
await prisma.$disconnect()
process.exit(fail > 0 ? 1 : 0)
