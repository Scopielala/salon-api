-- Purpose: Adds appointment notes and completion timestamps. Supports booking details and appointment completion tracking.
-- AlterTable
ALTER TABLE "appointments" ADD COLUMN     "completedAt" TIMESTAMP(3),
ADD COLUMN     "notes" TEXT;
