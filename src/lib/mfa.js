import crypto from 'crypto'
import bcrypt from 'bcryptjs'
// otplib v13+ ships a flat functional API — no `authenticator` singleton.
// `generate`/`verify` are async; `generateSecret`/`generateURI` are sync.
import { generate, verify, generateSecret, generateURI } from 'otplib'

// AES-256-GCM for the TOTP seed. The key must be a 32-byte value supplied via
// the MFA_ENCRYPTION_KEY env var (base64-encoded). If the key changes, every
// existing encrypted secret becomes unreadable — treat it as a permanent
// per-environment secret and never rotate without a key-version migration.
function getKey() {
  const raw = process.env.MFA_ENCRYPTION_KEY
  if (!raw) {
    throw new Error('MFA_ENCRYPTION_KEY is not set')
  }
  const key = Buffer.from(raw, 'base64')
  if (key.length !== 32) {
    throw new Error('MFA_ENCRYPTION_KEY must decode to exactly 32 bytes (base64 of 32 random bytes)')
  }
  return key
}

// Stored format: base64(iv || authTag || ciphertext). iv = 12 bytes, tag = 16.
export function encryptSecret(plain) {
  const key = getKey()
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
  const ciphertext = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return Buffer.concat([iv, tag, ciphertext]).toString('base64')
}

export function decryptSecret(blob) {
  const key = getKey()
  const buf = Buffer.from(blob, 'base64')
  const iv = buf.subarray(0, 12)
  const tag = buf.subarray(12, 28)
  const ciphertext = buf.subarray(28)
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv)
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8')
}

// Generates a fresh TOTP seed in otplib's base32 dialect. Use the same library
// to verify so the encoding matches.
export function newTotpSecret() {
  return generateSecret()
}

// otpauth:// URI consumed by Google Authenticator / Authy / 1Password etc.
// `account` is what the authenticator app shows under the issuer — use the
// user's email so they can distinguish multiple Bizotic accounts.
export function buildOtpauthUri({ secret, account, issuer = 'Bizotic One' }) {
  return generateURI({ strategy: 'totp', issuer, label: account, secret })
}

// TOTP check with otplib's default 30-second window plus a 1-step tolerance
// on either side (90s effective window) to soak up clock skew. Codes are
// 6 digits. Async because otplib v13's verify is async.
//
// IMPORTANT: otplib v13's `verify` resolves to { valid: boolean, delta?, epoch?, timeStep? }.
// Returning the object directly would be truthy and silently accept any
// well-formed digit string. Unpack `.valid` here so callers can `if (await verifyTotp(...))`.
export async function verifyTotp({ secretPlain, code }) {
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) return false
  try {
    const result = await verify({ secret: secretPlain, token: code, epochTolerance: 1 })
    return result?.valid === true
  } catch {
    return false
  }
}

// Async helper used by tests/seeds that need to generate the current TOTP
// for a known secret. Kept as a thin wrapper so callers don't import otplib.
export async function generateTotp(secret) {
  return await generate({ secret })
}

// Ten plaintext 12-char alphanumeric codes shown ONCE during enrollment, and
// ten bcrypt hashes persisted to the DB. On a login challenge the user can
// substitute any single code for the TOTP digit; the matching hash is removed
// from the array so it can't be used twice.
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // omit I, O, 0, 1 for legibility
export async function generateRecoveryCodes() {
  const plain = []
  for (let i = 0; i < 10; i++) {
    const bytes = crypto.randomBytes(12)
    let code = ''
    for (let j = 0; j < 12; j++) {
      code += RECOVERY_ALPHABET[bytes[j] % RECOVERY_ALPHABET.length]
      if (j === 3 || j === 7) code += '-'
    }
    plain.push(code)
  }
  const hashed = await Promise.all(plain.map((c) => bcrypt.hash(c, 10)))
  return { plain, hashed }
}

// Normalises a user-typed recovery code (strips dashes/whitespace, uppercases)
// and tries to match it against every stored hash. Returns the index of the
// match or -1 — caller is responsible for removing that index from the array
// so the code can't be re-used.
export async function findRecoveryMatch(typed, hashedList) {
  const normalised = String(typed || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (normalised.length !== 12) return -1
  // Rebuild the dashed form because hashes were computed against the dashed string.
  const dashed = `${normalised.slice(0, 4)}-${normalised.slice(4, 8)}-${normalised.slice(8, 12)}`
  for (let i = 0; i < hashedList.length; i++) {
    if (await bcrypt.compare(dashed, hashedList[i])) return i
  }
  return -1
}
