-- Sprint 1: password reset + auth hardening
--
-- Additive only: extends the LoginAttemptResult enum with UNVERIFIED and
-- RATE_LIMITED, adds the PasswordResetToken table for self-serve password
-- recovery. Safe to apply before the new app code deploys.

-- 1. Extend LoginAttemptResult enum
ALTER TYPE "LoginAttemptResult" ADD VALUE IF NOT EXISTS 'UNVERIFIED';
ALTER TYPE "LoginAttemptResult" ADD VALUE IF NOT EXISTS 'RATE_LIMITED';

-- 2. Create PasswordResetToken
CREATE TABLE "PasswordResetToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PasswordResetToken_tokenHash_key" ON "PasswordResetToken"("tokenHash");
CREATE INDEX "PasswordResetToken_userId_idx" ON "PasswordResetToken"("userId");

ALTER TABLE "PasswordResetToken"
    ADD CONSTRAINT "PasswordResetToken_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
