-- Sprint 2: signup hardening
--
-- Records the timestamp at which a user accepted the Terms & Conditions.
-- Optional — pre-Sprint-2 accounts have it as NULL and no enforcement runs
-- retroactively. New signups always set it.

ALTER TABLE "User" ADD COLUMN "acceptedTermsAt" TIMESTAMP(3);
