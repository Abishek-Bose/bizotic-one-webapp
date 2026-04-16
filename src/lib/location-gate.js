import prisma from './prisma'

// Prefer proxy headers — behind a CDN / reverse proxy the socket IP isn't useful.
export function getClientIp(req) {
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return req.headers.get('x-real-ip') || null
}

// Convert a dotted-quad IPv4 to a 32-bit unsigned integer.
function ipToLong(ip) {
  const parts = ip.split('.').map(Number)
  if (parts.length !== 4) return null
  if (parts.some(p => Number.isNaN(p) || p < 0 || p > 255)) return null
  return ((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]
}

// Matches a single IPv4 against an allowlist entry — exact string or CIDR.
// IPv6 exact matches fall through to string equality.
export function ipMatches(ip, entry) {
  if (!ip || !entry) return false
  if (ip === entry) return true
  if (!entry.includes('/')) return false
  const [cidrIp, bitsStr] = entry.split('/')
  const bits = parseInt(bitsStr, 10)
  if (Number.isNaN(bits) || bits < 0 || bits > 32) return false
  const a = ipToLong(ip)
  const b = ipToLong(cidrIp)
  if (a === null || b === null) return false
  const mask = bits === 0 ? 0 : ((~0) << (32 - bits)) >>> 0
  return (a & mask) === (b & mask)
}

// Great-circle distance in metres between two lat/lng pairs.
export function haversineDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000
  const toRad = x => (x * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a))
}

// Returns { allowed, reason } — `reason` is always safe to show the user.
// Rules:
//  1. No office configured → allow (don't lock admins out before they set it up).
//  2. IP in allowlist → allow.
//  3. Client-reported lat/lng within radius → allow.
//  4. Active approved WFH covering today → allow.
//  5. Otherwise → deny.
export async function checkLocationGate({ userId, ip, lat, lng }) {
  const office = await prisma.officeLocation.findUnique({ where: { id: 'default' } })
  if (!office) {
    return { allowed: true, reason: 'Office location not yet configured' }
  }

  if (ip && (office.ipAllowlist || []).some(entry => ipMatches(ip, entry))) {
    return { allowed: true, reason: 'Office IP' }
  }

  if (lat != null && lng != null && Number.isFinite(lat) && Number.isFinite(lng)) {
    const d = haversineDistanceMeters(lat, lng, office.lat, office.lng)
    if (d <= office.radiusMeters) {
      return { allowed: true, reason: `Inside geofence (${Math.round(d)}m)` }
    }
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const wfh = await prisma.wfhRequest.findFirst({
    where: {
      userId,
      status: 'APPROVED',
      startDate: { lte: today },
      endDate: { gte: today },
    },
  })
  if (wfh) {
    return { allowed: true, reason: 'Approved WFH for today' }
  }

  return {
    allowed: false,
    reason: 'Login is allowed only from the office network/location. Ask admin to approve a WFH request if you need to work remotely.',
  }
}
