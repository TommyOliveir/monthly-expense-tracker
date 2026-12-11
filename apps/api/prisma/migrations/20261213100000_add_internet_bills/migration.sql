-- AlterEnum (PostgreSQL 12+ allows this in the migration transaction, since
-- nothing below uses the new value)
ALTER TYPE "ChargeKind" ADD VALUE 'INTERNET';

-- AlterTable
ALTER TABLE "units" ADD COLUMN     "hasInternet" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "internet_bills" (
    "id" TEXT NOT NULL,
    "periodYear" INTEGER NOT NULL,
    "periodMonth" INTEGER NOT NULL,
    "billedOn" DATE NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "chargeId" TEXT,

    CONSTRAINT "internet_bills_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "internet_bills_chargeId_key" ON "internet_bills"("chargeId");

-- CreateIndex
CREATE INDEX "internet_bills_userId_periodYear_periodMonth_idx" ON "internet_bills"("userId", "periodYear", "periodMonth");

-- CreateIndex
CREATE UNIQUE INDEX "internet_bills_unitId_periodYear_periodMonth_key" ON "internet_bills"("unitId", "periodYear", "periodMonth");

-- AddForeignKey
ALTER TABLE "internet_bills" ADD CONSTRAINT "internet_bills_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internet_bills" ADD CONSTRAINT "internet_bills_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internet_bills" ADD CONSTRAINT "internet_bills_chargeId_fkey" FOREIGN KEY ("chargeId") REFERENCES "charges"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Prisma can't express these value rules; the API validates them too.
ALTER TABLE "internet_bills" ADD CONSTRAINT "internet_bills_period_month_check" CHECK ("periodMonth" BETWEEN 1 AND 12);
ALTER TABLE "internet_bills" ADD CONSTRAINT "internet_bills_amount_check" CHECK ("amount" >= 0);
