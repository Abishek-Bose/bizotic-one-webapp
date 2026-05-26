-- Sprint 3 PR 3: TOTP-based two-factor authentication
--
-- Adds an optional MFA flag on User and a one-to-one UserMfaSecret table
-- holding the encrypted TOTP seed + hashed recovery codes. Additive only;
-- existing users keep mfaEnabled = false and skip the MFA challenge.

ALTER TABLE "User" ADD COLUMN "mfaEnabled" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "UserMfaSecret" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "secretEncrypted" TEXT NOT NULL,
    "recoveryCodes" TEXT[],
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserMfaSecret_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "UserMfaSecret_userId_key" ON "UserMfaSecret"("userId");

ALTER TABLE "UserMfaSecret"
    ADD CONSTRAINT "UserMfaSecret_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
