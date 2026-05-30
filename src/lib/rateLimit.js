import prisma from '@/lib/prisma'

const LOGIN_WINDOW_MS = 15 * 60 * 1000
const LOGIN_MAX_ATTEMPTS = 5

const PASSWORD_RESET_WINDOW_MS = 60 * 60 * 1000
const PASSWORD_RESET_MAX_REQUESTS = 3

const VERIFY_RESEND_WINDOW_MS = 5 * 60 * 1000

// Sprint 5 hardening — MFA rate limit. Tighter than the login limit
// because the threat model is "attacker already has the password and is
// brute-forcing the 6-digit code inside the 5-minute mfaChallenge window."
// 5 attempts per user per 15-min window is generous for a real user
// retyping a code and crushing for an attacker burning the 1M space.
const MFA_WINDOW_MS = 15 * 60 * 1000
const MFA_MAX_ATTEMPTS = 5

// Count recent failures keyed on the email AND the IP. Tripping either
// threshold blocks the next attempt for the rest of the window.
export async function checkLoginRateLimit({ email, ip }) {
  const since = new Date(Date.now() - LOGIN_WINDOW_MS)
  const failureResults = ['BAD_PASSWORD', 'UNVERIFIED']

  const [byEmail, byIp] = await Promise.all([
    email
      ? prisma.loginAttempt.count({
          where: { email, result: { in: failureResults }, createdAt: { gte: since } },
        })
      : 0,
    ip
      ? prisma.loginAttempt.count({
          where: { ipAddress: ip, result: { in: failureResults }, createdAt: { gte: since } },
        })
      : 0,
  ])

  const attempts = Math.max(byEmail, byIp)
  return {
    blocked: attempts >= LOGIN_MAX_ATTEMPTS,
    retryAfterSeconds: LOGIN_WINDOW_MS / 1000,
    attempts,
  }
}

// Silent throttle for password-reset requests (max 3 per email per hour).
// Counts only PasswordResetToken rows, not the noisier LoginAttempt log.
export async function checkPasswordResetRateLimit({ userId }) {
  if (!userId) return { blocked: false }
  const since = new Date(Date.now() - PASSWORD_RESET_WINDOW_MS)
  const recent = await prisma.passwordResetToken.count({
    where: { userId, createdAt: { gte: since } },
  })
  return { blocked: recent >= PASSWORD_RESET_MAX_REQUESTS }
}

// Counts MFA_FAILED attempts for one user across the rate-limit window.
// Tripping the threshold blocks /api/auth/mfa/verify-login until the
// window slides past.
export async function checkMfaRateLimit({ userId }) {
  if (!userId) return { blocked: false, attempts: 0, retryAfterSeconds: MFA_WINDOW_MS / 1000 }
  const since = new Date(Date.now() - MFA_WINDOW_MS)
  const attempts = await prisma.loginAttempt.count({
    where: { userId, result: 'MFA_FAILED', createdAt: { gte: since } },
  })
  return {
    blocked: attempts >= MFA_MAX_ATTEMPTS,
    attempts,
    retryAfterSeconds: MFA_WINDOW_MS / 1000,
  }
}

// Throttle resend-verification-email to 1 send per user per 5min using the
// most-recent EmailVerificationToken.createdAt as the cooldown anchor.
export async function checkVerifyResendRateLimit({ userId }) {
  if (!userId) return { blocked: false }
  const latest = await prisma.emailVerificationToken.findFirst({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    select: { createdAt: true },
  })
  if (!latest) return { blocked: false }
  const elapsed = Date.now() - latest.createdAt.getTime()
  return { blocked: elapsed < VERIFY_RESEND_WINDOW_MS }
}
