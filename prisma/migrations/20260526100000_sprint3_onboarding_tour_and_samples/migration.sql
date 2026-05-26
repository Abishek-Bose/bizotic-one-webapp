-- Sprint 3 PR 2: first-run welcome tour + sample data flags
--
-- Adds two timestamps on Organization (tour dismissal, samples-seeded marker)
-- and a Boolean flag on Client / Deal / Task / Lead that the onboarding
-- sample-data seeder sets, and the "Clear sample data" action queries
-- against. All additive, no backfill, safe to apply before the new code.

ALTER TABLE "Organization" ADD COLUMN "tourDismissedAt" TIMESTAMP(3);
ALTER TABLE "Organization" ADD COLUMN "samplesSeededAt" TIMESTAMP(3);

ALTER TABLE "Client" ADD COLUMN "isSample" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Task"   ADD COLUMN "isSample" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Deal"   ADD COLUMN "isSample" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Lead"   ADD COLUMN "isSample" BOOLEAN NOT NULL DEFAULT false;

-- Speeds up the "any samples to show / clear?" lookup the clients page makes
-- on every visit. Partial index — only rows where isSample = true matter,
-- which is a vanishing fraction of the table.
CREATE INDEX "Client_isSample_partial_idx" ON "Client" ("organizationId") WHERE "isSample" = true;
