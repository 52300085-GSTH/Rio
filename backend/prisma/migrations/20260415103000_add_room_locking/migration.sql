-- Add lock metadata columns for seat-style room locking
ALTER TABLE "rooms"
ADD COLUMN "locked_by_user_id" TEXT,
ADD COLUMN "lock_time" TIMESTAMP(3),
ADD COLUMN "expiry_time" TIMESTAMP(3);

-- Map old status value before replacing enum
UPDATE "rooms"
SET "status" = 'LOCKED'
WHERE "status" = 'PENDING';

-- Replace RoomStatus enum to include LOCKED/BOOKED
CREATE TYPE "RoomStatus_new" AS ENUM (
  'AVAILABLE',
  'LOCKED',
  'BOOKED',
  'OCCUPIED',
  'MAINTENANCE',
  'CLEANING',
  'OUT_OF_ORDER'
);

ALTER TABLE "rooms"
ALTER COLUMN "status" DROP DEFAULT,
ALTER COLUMN "status" TYPE "RoomStatus_new"
USING ("status"::text::"RoomStatus_new");

ALTER TABLE "rooms"
ALTER COLUMN "status" SET DEFAULT 'AVAILABLE';

DROP TYPE "RoomStatus";
ALTER TYPE "RoomStatus_new" RENAME TO "RoomStatus";

-- Helpful index for auto-expire cleanup and lookups
CREATE INDEX "rooms_status_expiry_time_idx" ON "rooms"("status", "expiry_time");
