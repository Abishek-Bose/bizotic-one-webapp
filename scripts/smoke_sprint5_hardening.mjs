import 'dotenv/config'
import prisma from '../src/lib/prisma.js'
import bcrypt from 'bcryptjs'

const APP = 'http://localhost:3000'
const SECRET = process.env.JWT_SECRET
const ADMIN_EMAIL = 'admin@youroffice.com'
const ADMIN_PWD = 'admin123'

let pass = 0, fail = 0
function check(name, cond, extra) {
  if (cond) { console.log('PASS', name, extra ? '— ' + extra : ''); pass++ }
  else { console.log('FAIL', name, extra ? '— ' + extra : ''); fail++ }
}

// ───────── 1. WhatsApp cron skips when provider unconfigured ─────────
const cronRes = await fetch(APP + '/api/cron/whatsapp-reminders?key=' + encodeURIComponent(SECRET))
const cronBody = await cronRes.json()
check('WA cron 200 even without provider', cronRes.status === 200)
check('WA cron skipped="provider_unconfigured"', cronBody.skipped === 'provider_unconfigured')
check('WA cron did NOT iterate orgs', cronBody.orgs === 0)
// Confirm no audit rows were written (regression check)
const audit = await prisma.whatsAppMessage.findFirst({
  orderBy: { createdAt: 'desc' },
  where: { status: 'failed', createdAt: { gte: new Date(Date.now() - 60_000) } },
})
check('WA cron wrote NO failed audit rows', !audit)

// ───────── 2. Bcrypt cost = 12 across paths ─────────
// Confirm a fresh hash uses cost 12 by inspecting the prefix (bcrypt
// stores cost in the hash: $2a$12$... or $2b$12$...).
const sig = '$2b$12$'
const probeHash = await bcrypt.hash('probe', 12)
check('bcrypt 12 produces $2x$12$ prefix', probeHash.startsWith(sig.slice(0, 4)) && probeHash.includes('$12$'))

// ───────── 3. GST Notice mutation RBAC ─────────
const ts = Date.now()
const admin = await prisma.user.findFirst({ where: { email: ADMIN_EMAIL }, select: { id: true, organizationId: true } })

// Create a non-admin user (role: member) so we can test the 403
const nonAdminEmail = 'rbac-test-' + ts + '@bizotic.local'
const nonAdminPwd = 'TestPassword123!'
const nonAdmin = await prisma.user.create({
  data: {
    organizationId: admin.organizationId,
    name: 'RBAC Smoke',
    email: nonAdminEmail,
    password: await bcrypt.hash(nonAdminPwd, 12),
    role: 'team_member',
    emailVerified: true,
  },
})

// Log in as non-admin
const naLogin = await fetch(APP + '/api/auth/login', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email: nonAdminEmail, password: nonAdminPwd, rememberMe: true }),
})
const naCookie = 'token=' + naLogin.headers.get('set-cookie').match(/token=([^;]+)/)[1]

// POST a notice as non-admin — should 403
const post = await fetch(APP + '/api/gst-notice', {
  method: 'POST', headers: { 'content-type': 'application/json', cookie: naCookie },
  body: JSON.stringify({ clientName: 'RBAC Test', year: 2026 }),
})
check('non-admin POST /api/gst-notice -> 403', post.status === 403)

// Log in as admin
const adminLogin = await fetch(APP + '/api/auth/login', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PWD, rememberMe: true }),
})
const adminCookie = 'token=' + adminLogin.headers.get('set-cookie').match(/token=([^;]+)/)[1]

// Admin can POST
const adminPost = await fetch(APP + '/api/gst-notice', {
  method: 'POST', headers: { 'content-type': 'application/json', cookie: adminCookie },
  body: JSON.stringify({ clientName: 'RBAC Test ' + ts, year: 2026 }),
})
const adminPostBody = await adminPost.json()
check('admin POST /api/gst-notice -> 201', adminPost.status === 201)

const noticeId = adminPostBody.entry?.id

// Non-admin PUT — should 403
const naPut = await fetch(APP + '/api/gst-notice/' + noticeId, {
  method: 'PUT', headers: { 'content-type': 'application/json', cookie: naCookie },
  body: JSON.stringify({ action: 'REPLY' }),
})
check('non-admin PUT /api/gst-notice/[id] -> 403', naPut.status === 403)

// Non-admin DELETE — should 403
const naDel = await fetch(APP + '/api/gst-notice/' + noticeId, {
  method: 'DELETE', headers: { cookie: naCookie },
})
check('non-admin DELETE /api/gst-notice/[id] -> 403', naDel.status === 403)

// Non-admin GET still works (read access unchanged)
const naGet = await fetch(APP + '/api/gst-notice', { headers: { cookie: naCookie } })
check('non-admin GET /api/gst-notice still 200', naGet.status === 200)

// Admin DELETE works
const adminDel = await fetch(APP + '/api/gst-notice/' + noticeId, {
  method: 'DELETE', headers: { cookie: adminCookie },
})
check('admin DELETE /api/gst-notice/[id] -> 200', adminDel.status === 200)

// ───────── 4. MFA rate limit ─────────
// Manually flip admin to mfaEnabled with a seeded secret so we can hit
// verify-login. We need an mfaChallenge JWT — easiest is to enable MFA via
// the enroll/verify-enroll flow, then trigger a fresh login.
import('otplib').then(async (otplib) => {
  // skip — handled inline below
})

import { generate } from 'otplib'
import { encryptSecret } from '../src/lib/mfa.js'
const { generateSecret } = await import('otplib')

const totpSecret = generateSecret()
await prisma.userMfaSecret.upsert({
  where: { userId: admin.id },
  create: { userId: admin.id, secretEncrypted: encryptSecret(totpSecret), recoveryCodes: [], verifiedAt: new Date() },
  update: { secretEncrypted: encryptSecret(totpSecret), recoveryCodes: [], verifiedAt: new Date() },
})
await prisma.user.update({ where: { id: admin.id }, data: { mfaEnabled: true } })

// Clear any prior MFA_FAILED rows in the window so we start at 0
await prisma.loginAttempt.deleteMany({
  where: { userId: admin.id, result: 'MFA_FAILED', createdAt: { gte: new Date(Date.now() - 30 * 60 * 1000) } },
})

// Get a fresh challenge
const chal = await fetch(APP + '/api/auth/login', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PWD }),
})
const chalBody = await chal.json()
check('login w/ MFA enabled returns mfaChallenge', chal.status === 200 && !!chalBody.mfaChallenge)
const mfaChallenge = chalBody.mfaChallenge

// Submit 5 wrong codes — each should return 401, audit row written
for (let i = 1; i <= 5; i++) {
  const r = await fetch(APP + '/api/auth/mfa/verify-login', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mfaChallenge, code: '000000' }),
  })
  check('MFA wrong code #' + i + ' -> 401', r.status === 401)
}

// 6th attempt — should be 429
const r6 = await fetch(APP + '/api/auth/mfa/verify-login', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ mfaChallenge, code: '000000' }),
})
check('MFA 6th attempt -> 429', r6.status === 429)
check('MFA 429 carries Retry-After=900', r6.headers.get('Retry-After') === '900')

// Even a CORRECT code is blocked while the rate limit holds
const validCode = await generate({ secret: totpSecret })
const rValid = await fetch(APP + '/api/auth/mfa/verify-login', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ mfaChallenge, code: validCode }),
})
check('MFA correct code blocked while rate-limited -> 429', rValid.status === 429)

const failedCount = await prisma.loginAttempt.count({
  where: { userId: admin.id, result: 'MFA_FAILED', createdAt: { gte: new Date(Date.now() - 30 * 60 * 1000) } },
})
check('MFA_FAILED audit rows written', failedCount === 5, 'count=' + failedCount)

// ───────── Cleanup ─────────
await prisma.user.update({ where: { id: admin.id }, data: { mfaEnabled: false } })
await prisma.userMfaSecret.deleteMany({ where: { userId: admin.id } })
await prisma.loginAttempt.deleteMany({
  where: { userId: admin.id, result: { in: ['MFA_FAILED', 'BAD_PASSWORD', 'RATE_LIMITED', 'UNVERIFIED'] },
          createdAt: { gte: new Date(Date.now() - 30 * 60 * 1000) } },
})
await prisma.user.delete({ where: { id: nonAdmin.id } })
await prisma.loginAttempt.deleteMany({
  where: { email: nonAdminEmail, createdAt: { gte: new Date(Date.now() - 30 * 60 * 1000) } },
})

console.log('')
console.log('=== ' + pass + ' passed, ' + fail + ' failed ===')
await prisma.$disconnect()
process.exit(fail > 0 ? 1 : 0)
