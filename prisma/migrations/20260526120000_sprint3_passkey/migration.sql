-- Sprint 3 Passkey PR: WebAuthn credentials
--
-- One row per registered passkey / security key per user. credentialId is
-- the WebAuthn-spec base64url id, globally unique. publicKey is the COSE-
-- encoded bytes. counter increments on every verify to detect cloned keys.

CREATE TABLE "UserWebauthnCredential" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "credentialId" TEXT NOT NULL,
    "publicKey" BYTEA NOT NULL,
    "counter" BIGINT NOT NULL DEFAULT 0,
    "transports" TEXT[],
    "deviceName" TEXT,
    "lastUsedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserWebauthnCredential_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "UserWebauthnCredential_credentialId_key" ON "UserWebauthnCredential"("credentialId");
CREATE INDEX "UserWebauthnCredential_userId_idx" ON "UserWebauthnCredential"("userId");

ALTER TABLE "UserWebauthnCredential"
    ADD CONSTRAINT "UserWebauthnCredential_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
