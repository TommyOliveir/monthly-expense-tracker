-- CreateEnum
CREATE TYPE "MeterUtility" AS ENUM ('ELECTRICITY', 'WATER');

-- AlterEnum (PostgreSQL 12+ allows this in the migration transaction, since
-- nothing below uses the new values)
ALTER TYPE "ChargeKind" ADD VALUE 'ELECTRICITY';
ALTER TYPE "ChargeKind" ADD VALUE 'WATER';

-- AlterTable
ALTER TABLE "units" ADD COLUMN     "hasElectricMeter" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hasWaterMeter" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "meter_readings" (
    "id" TEXT NOT NULL,
    "utility" "MeterUtility" NOT NULL,
    "periodYear" INTEGER NOT NULL,
    "periodMonth" INTEGER NOT NULL,
    "readOn" DATE NOT NULL,
    "previousReading" DECIMAL(10,2) NOT NULL,
    "currentReading" DECIMAL(10,2) NOT NULL,
    "rate" DECIMAL(10,4) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "chargeId" TEXT,

    CONSTRAINT "meter_readings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "meter_readings_chargeId_key" ON "meter_readings"("chargeId");

-- CreateIndex
CREATE INDEX "meter_readings_userId_periodYear_periodMonth_idx" ON "meter_readings"("userId", "periodYear", "periodMonth");

-- CreateIndex
CREATE UNIQUE INDEX "meter_readings_unitId_utility_periodYear_periodMonth_key" ON "meter_readings"("unitId", "utility", "periodYear", "periodMonth");

-- AddForeignKey
ALTER TABLE "meter_readings" ADD CONSTRAINT "meter_readings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meter_readings" ADD CONSTRAINT "meter_readings_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meter_readings" ADD CONSTRAINT "meter_readings_chargeId_fkey" FOREIGN KEY ("chargeId") REFERENCES "charges"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Prisma can't express these value rules; the API validates them too.
ALTER TABLE "meter_readings" ADD CONSTRAINT "meter_readings_period_month_check" CHECK ("periodMonth" BETWEEN 1 AND 12);
ALTER TABLE "meter_readings" ADD CONSTRAINT "meter_readings_values_check" CHECK ("previousReading" >= 0 AND "currentReading" >= "previousReading" AND "rate" >= 0);
