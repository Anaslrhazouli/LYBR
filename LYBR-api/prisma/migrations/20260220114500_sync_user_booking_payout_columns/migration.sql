-- Sync DB columns with current Prisma schema (safe/idempotent)

-- User manual payout fields
ALTER TABLE "User"
ADD COLUMN IF NOT EXISTS "iban" TEXT,
ADD COLUMN IF NOT EXISTS "ibanHolderName" TEXT;

-- Booking payout tracking fields
ALTER TABLE "Booking"
ADD COLUMN IF NOT EXISTS "paidOut" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "paidOutAt" TIMESTAMP(3);

-- Payout admin workflow fields
ALTER TABLE "Payout"
ADD COLUMN IF NOT EXISTS "adminNote" TEXT,
ADD COLUMN IF NOT EXISTS "rejectionReason" TEXT;

-- Ensure enum value used by current schema exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_type
    WHERE typname = 'PayoutStatus'
  ) THEN
    ALTER TYPE "PayoutStatus" ADD VALUE IF NOT EXISTS 'rejected';
  END IF;
END
$$;
