-- Add actorId (nullable FK to User) to Notification
-- Named relations: NotificationRecipient (recipient), NotificationActor (actor)

ALTER TABLE "Notification" ADD COLUMN "actorId" TEXT;

ALTER TABLE "Notification"
  ADD CONSTRAINT "Notification_actorId_fkey"
  FOREIGN KEY ("actorId") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");
CREATE INDEX "Notification_actorId_idx" ON "Notification"("actorId");
