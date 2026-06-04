-- Add auto-billing fields to Item and service/billingFrequency to Task
ALTER TABLE "Item" ADD COLUMN "autoBillEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Item" ADD COLUMN "autoBillFrequencies" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Item" ADD COLUMN "autoBillDay" INTEGER;
ALTER TABLE "Task" ADD COLUMN "service" TEXT;
ALTER TABLE "Task" ADD COLUMN "billingFrequency" TEXT;
