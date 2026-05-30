-- Sprint 5 hardening: track failed MFA / recovery-code submissions in the
-- LoginAttempt audit table so the new MFA rate limiter has something to
-- count. Additive enum value — Postgres 12+ supports IF NOT EXISTS.

ALTER TYPE "LoginAttemptResult" ADD VALUE IF NOT EXISTS 'MFA_FAILED';
