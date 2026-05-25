-- ============================================================================
-- Multi-tenancy backfill: assign all pre-existing data to one Default
-- Organization, grandfathered onto a free internal ENTERPRISE plan.
--
-- ORDER OF OPERATIONS:
--   1. `npx prisma db push`  (adds nullable organizationId columns + new tables)
--   2. Run THIS script        (creates default org, backfills, adds FK constraints)
--
-- Idempotent: safe to re-run. Uses ON CONFLICT and pg_constraint guards.
-- ============================================================================

BEGIN;

-- 1. Default Organization (internal, generous GST credit balance) -------------
INSERT INTO "Organization"
  (id, name, slug, "isInternal", "gstCreditBalance", "gstOverageCount", "onboardedAt", "createdAt", "updatedAt")
VALUES
  ('org-default', 'Default Organization', 'default', true, 1000000, 0, now(), now(), now())
ON CONFLICT (id) DO NOTHING;

-- 2. Grandfathered ENTERPRISE (annual, free) plan + subscription --------------
INSERT INTO "Plan"
  (id, code, cycle, name, amount, currency, "userLimit", "workboardLimit", "gstCredits", "isActive", "createdAt", "updatedAt")
VALUES
  ('plan-enterprise-internal', 'ENTERPRISE', 'ANNUAL', 'Enterprise (Internal)', 0, 'INR', -1, -1, -1, true, now(), now())
ON CONFLICT (code, cycle) DO NOTHING;

INSERT INTO "Subscription"
  (id, "organizationId", "planId", status, "createdAt", "updatedAt")
SELECT 'sub-default', 'org-default', p.id, 'ACTIVE', now(), now()
FROM "Plan" p
WHERE p.code = 'ENTERPRISE' AND p.cycle = 'ANNUAL'
ON CONFLICT ("organizationId") DO NOTHING;

-- 3. Backfill organizationId on every tenant-scoped table ---------------------
DO $$
DECLARE
  t text;
  tables text[] := ARRAY[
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
    'TaskCategoryDeadline'
  ];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    EXECUTE format(
      'UPDATE %I SET "organizationId" = ''org-default'' WHERE "organizationId" IS NULL',
      t
    );
  END LOOP;
END $$;

-- HiddenNavSection has a composite PK (organizationId, key). If db push
-- recreated it empty, there is nothing to backfill. If rows survived with a
-- NULL/blank org, attach them:
UPDATE "HiddenNavSection" SET "organizationId" = 'org-default'
WHERE "organizationId" IS NULL OR "organizationId" = '';

-- 4. Existing users: current admins become org owners; all are trusted-verified
UPDATE "User" SET "orgRole" = 'org-owner' WHERE role IN ('admin', 'sub-admin');
UPDATE "User" SET "emailVerified" = true WHERE "emailVerified" = false;

-- 5. Add FK constraints organizationId -> Organization(id) (idempotent) -------
DO $$
DECLARE
  t text;
  tables text[] := ARRAY[
    'User','ProfileRequest','Client','PartyAddress','GstDetail','Task','Activity',
    'File','Notification','Team','DailyReport','ReportAuditEntry','ReportComment',
    'TimeLog','Billing','ItemCategory','ItemUnit','Item','StockAdjustment','Invoice',
    'InvoiceItem','Payment','Expense','CompanySettings','RecurringInvoice','Attendance',
    'ChatMessage','MessageSeen','LoginHistory','Faq','Deal','Lead','NetPriceQuote',
    'NetPriceQuoteItem','GstFilingEntry','GstSuspendEntry','GstRegistrationEntry',
    'GstCancelEntry','Form10Entry','OfficeLocation','WfhRequest','Holiday','Policy',
    'LoginAttempt','LeaveRequest','GstNoticeEntry','AccountingClient','AccountingGstDetail',
    'GstActivity','HiddenNavSection','CalendarEvent','ChatSettings','Role','RolePermission',
    'UserPermissionOverride','SupportTicket','DscEntry','McaActivity','McaFormDeadline',
    'TaskCategoryDeadline'
  ];
  cname text;
BEGIN
  FOREACH t IN ARRAY tables LOOP
    cname := t || '_organizationId_fkey';
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = cname) THEN
      EXECUTE format(
        'ALTER TABLE %I ADD CONSTRAINT %I FOREIGN KEY ("organizationId") REFERENCES "Organization"(id) ON DELETE CASCADE ON UPDATE CASCADE',
        t, cname
      );
    END IF;
  END LOOP;
END $$;

COMMIT;

-- VERIFY (run after commit; every count should be 0):
--   SELECT 'Client' tbl, count(*) FROM "Client" WHERE "organizationId" IS NULL
--   UNION ALL SELECT 'Invoice', count(*) FROM "Invoice" WHERE "organizationId" IS NULL
--   UNION ALL SELECT 'User', count(*) FROM "User" WHERE "organizationId" IS NULL;
