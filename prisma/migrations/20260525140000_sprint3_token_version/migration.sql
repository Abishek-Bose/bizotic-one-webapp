-- Sprint 3 PR 1: server-side JWT revocation
--
-- Adds a per-user monotonic counter. Every login bakes the current value into
-- the JWT as the `tv` claim. getAuthUser re-reads it from the DB on each
-- request and rejects tokens whose tv doesn't match. Bumping User.tokenVersion
-- (on logout, password reset, password change, or admin force-logout)
-- instantly invalidates every outstanding session for that user.
--
-- Additive, NOT NULL DEFAULT 0 — existing rows are fine. Pre-Sprint-3 JWTs
-- carry no `tv` claim; getAuthUser accepts them as legacy until they expire.

ALTER TABLE "User" ADD COLUMN "tokenVersion" INTEGER NOT NULL DEFAULT 0;
