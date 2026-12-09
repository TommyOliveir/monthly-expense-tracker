-- CreateEnum
CREATE TYPE "ChargeKind" AS ENUM ('RENT', 'DEPOSIT', 'STAY', 'OTHER');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'GCASH', 'MAYA', 'BANK_TRANSFER', 'CHECK', 'OTHER');

-- AlterEnum
ALTER TYPE "AttachmentKind" ADD VALUE 'PAYMENT_RECEIPT';

-- AlterTable
ALTER TABLE "attachments" ADD COLUMN     "paymentId" TEXT;

-- CreateTable
CREATE TABLE "charges" (
    "id" TEXT NOT NULL,
    "kind" "ChargeKind" NOT NULL,
    "description" TEXT,
    "periodYear" INTEGER,
    "periodMonth" INTEGER,
    "dueDate" DATE NOT NULL,
    "amountDue" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "leaseId" TEXT,
    "stayId" TEXT,

    CONSTRAINT "charges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "paidOn" DATE NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "reference" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "chargeId" TEXT NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "charges_userId_dueDate_idx" ON "charges"("userId", "dueDate");

-- CreateIndex
CREATE UNIQUE INDEX "charges_leaseId_kind_periodYear_periodMonth_key" ON "charges"("leaseId", "kind", "periodYear", "periodMonth");

-- CreateIndex
CREATE UNIQUE INDEX "charges_stayId_kind_periodYear_periodMonth_key" ON "charges"("stayId", "kind", "periodYear", "periodMonth");

-- CreateIndex
CREATE INDEX "payments_chargeId_idx" ON "payments"("chargeId");

-- CreateIndex
CREATE INDEX "payments_userId_paidOn_idx" ON "payments"("userId", "paidOn");

-- CreateIndex
CREATE INDEX "attachments_paymentId_kind_idx" ON "attachments"("paymentId", "kind");

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "payments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "charges" ADD CONSTRAINT "charges_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "charges" ADD CONSTRAINT "charges_leaseId_fkey" FOREIGN KEY ("leaseId") REFERENCES "leases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "charges" ADD CONSTRAINT "charges_stayId_fkey" FOREIGN KEY ("stayId") REFERENCES "stays"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_chargeId_fkey" FOREIGN KEY ("chargeId") REFERENCES "charges"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- A charge belongs to exactly one lease or stay.
ALTER TABLE "charges" ADD CONSTRAINT "charges_one_parent_check" CHECK (num_nonnulls("leaseId", "stayId") = 1);

-- RENT, DEPOSIT and STAY charges have a period (so the unique keys catch
-- duplicates when charges are generated again); OTHER charges have none but
-- need a description.
ALTER TABLE "charges" ADD CONSTRAINT "charges_period_check" CHECK (
  ("kind" = 'OTHER') = ("periodYear" IS NULL)
  AND ("periodYear" IS NULL) = ("periodMonth" IS NULL)
  AND ("periodMonth" IS NULL OR "periodMonth" BETWEEN 1 AND 12)
);
ALTER TABLE "charges" ADD CONSTRAINT "charges_description_check" CHECK ("kind" <> 'OTHER' OR "description" IS NOT NULL);
ALTER TABLE "charges" ADD CONSTRAINT "charges_amount_check" CHECK ("amountDue" > 0);
ALTER TABLE "payments" ADD CONSTRAINT "payments_amount_check" CHECK ("amount" > 0);

-- Payments can carry receipts: one more possible parent for attachments.
ALTER TABLE "attachments" DROP CONSTRAINT "attachments_one_parent_check";
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_one_parent_check" CHECK (num_nonnulls("propertyId", "unitId", "leaseId", "paymentId") = 1);
