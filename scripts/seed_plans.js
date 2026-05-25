// Seeds the global Plan catalog (BASIC/STANDARD/BUSINESS/ENTERPRISE x
// MONTHLY/ANNUAL). If Razorpay keys are present it also creates matching
// Razorpay plans and stores their ids. Idempotent.
require('dotenv').config()
const { PrismaClient } = require('@prisma/client')
const { PrismaNeon } = require('@prisma/adapter-neon')

const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

const LIMITS = {
  BASIC:      { userLimit: 1,  workboardLimit: 3,  gstCredits: 100 },
  STANDARD:   { userLimit: 5,  workboardLimit: 15, gstCredits: 1000 },
  BUSINESS:   { userLimit: 15, workboardLimit: 30, gstCredits: 5000 },
  ENTERPRISE: { userLimit: -1, workboardLimit: -1, gstCredits: -1 },
}
const PRICING = {
  BASIC:      { MONTHLY: 29900,  ANNUAL: 299900,  label: 'Basic' },
  STANDARD:   { MONTHLY: 59900,  ANNUAL: 599900,  label: 'Standard' },
  BUSINESS:   { MONTHLY: 119900, ANNUAL: 1199900, label: 'Business' },
  ENTERPRISE: { MONTHLY: 0,      ANNUAL: 0,       label: 'Enterprise' },
}

const KEY_ID = process.env.RAZORPAY_KEY_ID
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET
const rzpConfigured = Boolean(KEY_ID && KEY_SECRET)

async function createRazorpayPlan({ period, amount, name }) {
  const token = Buffer.from(`${KEY_ID}:${KEY_SECRET}`).toString('base64')
  const res = await fetch('https://api.razorpay.com/v1/plans', {
    method: 'POST',
    headers: { Authorization: `Basic ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ period, interval: 1, item: { name, amount, currency: 'INR' } }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data?.error?.description || `Razorpay plan create failed (${res.status})`)
  return data.id
}

async function main() {
  for (const code of Object.keys(LIMITS)) {
    for (const cycle of ['MONTHLY', 'ANNUAL']) {
      const amount = PRICING[code][cycle]
      const name = `${PRICING[code].label} (${cycle === 'MONTHLY' ? 'Monthly' : 'Annual'})`

      const existing = await prisma.plan.findFirst({ where: { code, cycle } })

      // Only self-serve, priced plans get a Razorpay plan id.
      let razorpayPlanId = existing?.razorpayPlanId || null
      if (rzpConfigured && code !== 'ENTERPRISE' && amount > 0 && !razorpayPlanId) {
        try {
          razorpayPlanId = await createRazorpayPlan({
            period: cycle === 'MONTHLY' ? 'monthly' : 'yearly',
            amount,
            name: `Bizotic ${name}`,
          })
          console.log(`  Razorpay plan created: ${name} -> ${razorpayPlanId}`)
        } catch (e) {
          console.warn(`  Razorpay plan skipped for ${name}: ${e.message}`)
        }
      }

      await prisma.plan.upsert({
        where: { code_cycle: { code, cycle } },
        update: {
          name, amount,
          userLimit: LIMITS[code].userLimit,
          workboardLimit: LIMITS[code].workboardLimit,
          gstCredits: LIMITS[code].gstCredits,
          razorpayPlanId,
          isActive: true,
        },
        create: {
          id: `plan-${code.toLowerCase()}-${cycle.toLowerCase()}`,
          code, cycle, name, amount, currency: 'INR',
          userLimit: LIMITS[code].userLimit,
          workboardLimit: LIMITS[code].workboardLimit,
          gstCredits: LIMITS[code].gstCredits,
          razorpayPlanId,
          isActive: true,
        },
      })
      console.log(`  upserted ${code} / ${cycle}`)
    }
  }
  console.log(rzpConfigured ? '\nPlans seeded (with Razorpay).' : '\nPlans seeded (Razorpay not configured — priced plans have no razorpayPlanId yet).')
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1) })
