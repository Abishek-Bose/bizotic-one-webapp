// Runs the multi-tenancy backfill through the Prisma client (no psql needed).
// Idempotent: safe to re-run. Mirrors prisma/migrations/manual/backfill_default_org.sql.
require('dotenv').config()
const { PrismaClient } = require('@prisma/client')
const { PrismaNeon } = require('@prisma/adapter-neon')

const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

const TENANT_TABLES = [
  'User','ProfileRequest','Client','PartyAddress','GstDetail','Task','Activity',
  'File','Notification','Team','DailyReport','ReportAuditEntry','ReportComment',
  'TimeLog','Billing','ItemCategory','ItemUnit','Item','StockAdjustment','Invoice',
  'InvoiceItem','Payment','Expense','CompanySettings','RecurringInvoice','Attendance',
  'ChatMessage','MessageSeen','LoginHistory','Faq','Deal','Lead','NetPriceQuote',
  'NetPriceQuoteItem','GstFilingEntry','GstSuspendEntry','GstRegistrationEntry',
  'GstCancelEntry','Form10Entry','OfficeLocation','WfhRequest','Holiday','Policy',
  'LoginAttempt','LeaveRequest','GstNoticeEntry','AccountingClient','AccountingGstDetail',
  'GstActivity','CalendarEvent','ChatSettings','Role','RolePermission',
  'UserPermissionOverride','SupportTicket','DscEntry','McaActivity','McaFormDeadline',
  'TaskCategoryDeadline',
]
const FK_TABLES = [...TENANT_TABLES, 'HiddenNavSection']
const ORG_ID = 'org-default'

async function main() {
  await prisma.organization.upsert({
    where: { id: ORG_ID },
    update: {},
    create: {
      id: ORG_ID, name: 'Default Organization', slug: 'default',
      isInternal: true, gstCreditBalance: 1000000, gstOverageCount: 0,
      onboardedAt: new Date(),
    },
  })

  const plan = await prisma.plan.upsert({
    where: { code_cycle: { code: 'ENTERPRISE', cycle: 'ANNUAL' } },
    update: {},
    create: {
      code: 'ENTERPRISE', cycle: 'ANNUAL', name: 'Enterprise (Internal)',
      amount: 0, currency: 'INR', userLimit: -1, workboardLimit: -1, gstCredits: -1,
      isActive: true,
    },
  })
  await prisma.subscription.upsert({
    where: { organizationId: ORG_ID },
    update: {},
    create: { organizationId: ORG_ID, planId: plan.id, status: 'ACTIVE' },
  })

  let totalUpdated = 0
  for (const t of TENANT_TABLES) {
    const n = await prisma.$executeRawUnsafe(
      `UPDATE "${t}" SET "organizationId" = '${ORG_ID}' WHERE "organizationId" IS NULL`
    )
    if (n) console.log(`  ${t}: ${n} rows`)
    totalUpdated += n
  }
  await prisma.$executeRawUnsafe(
    `UPDATE "HiddenNavSection" SET "organizationId" = '${ORG_ID}' WHERE "organizationId" = ''`
  ).catch(() => {})

  const owners = await prisma.user.updateMany({
    where: { role: { in: ['admin', 'sub-admin'] } },
    data: { orgRole: 'org-owner' },
  })
  await prisma.user.updateMany({
    where: { emailVerified: false },
    data: { emailVerified: true },
  })

  let fkAdded = 0
  for (const t of FK_TABLES) {
    const cname = `${t}_organizationId_fkey`
    await prisma.$executeRawUnsafe(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '${cname}') THEN
          ALTER TABLE "${t}" ADD CONSTRAINT "${cname}"
            FOREIGN KEY ("organizationId") REFERENCES "Organization"(id)
            ON DELETE CASCADE ON UPDATE CASCADE;
        END IF;
      END $$;
    `)
    fkAdded++
  }

  console.log(`\nBackfill complete.`)
  console.log(`  rows scoped to ${ORG_ID}: ${totalUpdated}`)
  console.log(`  admins promoted to org-owner: ${owners.count}`)
  console.log(`  FK constraints ensured: ${fkAdded}`)
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error('Backfill failed:', e)
    await prisma.$disconnect()
    process.exit(1)
  })
