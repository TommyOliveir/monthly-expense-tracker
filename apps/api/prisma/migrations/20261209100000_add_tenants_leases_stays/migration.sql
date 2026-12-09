-- CreateEnum
CREATE TYPE "GovIdType" AS ENUM ('PHILSYS', 'DRIVERS_LICENSE', 'PASSPORT', 'UMID', 'SSS', 'PRC', 'POSTAL', 'VOTERS', 'OTHER');

-- CreateEnum
CREATE TYPE "LeaseStatus" AS ENUM ('ACTIVE', 'ENDED', 'TERMINATED');

-- CreateEnum
CREATE TYPE "StaySource" AS ENUM ('DIRECT', 'AIRBNB', 'BOOKING', 'OTHER');

-- AlterTable
ALTER TABLE "attachments" ADD COLUMN     "leaseId" TEXT;

-- CreateTable
CREATE TABLE "tenants" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "govIdType" "GovIdType",
    "govIdLast4" VARCHAR(4),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "tenants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "emergency_contacts" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "relationship" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "tenantId" TEXT NOT NULL,

    CONSTRAINT "emergency_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leases" (
    "id" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE,
    "monthlyRent" DECIMAL(12,2) NOT NULL,
    "dueDay" INTEGER NOT NULL,
    "advanceMonths" INTEGER NOT NULL DEFAULT 1,
    "depositMonths" INTEGER NOT NULL DEFAULT 2,
    "depositAmount" DECIMAL(12,2) NOT NULL,
    "status" "LeaseStatus" NOT NULL DEFAULT 'ACTIVE',
    "endedOn" DATE,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,

    CONSTRAINT "leases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stays" (
    "id" TEXT NOT NULL,
    "checkIn" DATE NOT NULL,
    "checkOut" DATE NOT NULL,
    "nightlyRate" DECIMAL(12,2) NOT NULL,
    "guests" INTEGER NOT NULL DEFAULT 1,
    "cleaningFee" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "source" "StaySource" NOT NULL DEFAULT 'DIRECT',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,

    CONSTRAINT "stays_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tenants_userId_fullName_idx" ON "tenants"("userId", "fullName");

-- CreateIndex
CREATE INDEX "emergency_contacts_tenantId_idx" ON "emergency_contacts"("tenantId");

-- CreateIndex
CREATE INDEX "leases_unitId_startDate_idx" ON "leases"("unitId", "startDate");

-- CreateIndex
CREATE INDEX "leases_tenantId_idx" ON "leases"("tenantId");

-- CreateIndex
CREATE INDEX "leases_userId_idx" ON "leases"("userId");

-- CreateIndex
CREATE INDEX "stays_unitId_checkIn_idx" ON "stays"("unitId", "checkIn");

-- CreateIndex
CREATE INDEX "stays_tenantId_idx" ON "stays"("tenantId");

-- CreateIndex
CREATE INDEX "stays_userId_idx" ON "stays"("userId");

-- CreateIndex
CREATE INDEX "attachments_leaseId_kind_idx" ON "attachments"("leaseId", "kind");

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_leaseId_fkey" FOREIGN KEY ("leaseId") REFERENCES "leases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emergency_contacts" ADD CONSTRAINT "emergency_contacts_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leases" ADD CONSTRAINT "leases_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leases" ADD CONSTRAINT "leases_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leases" ADD CONSTRAINT "leases_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stays" ADD CONSTRAINT "stays_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stays" ADD CONSTRAINT "stays_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stays" ADD CONSTRAINT "stays_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE NO ACTION ON UPDATE CASCADE;


-- OCCUPIED is now derived from leases and stays, never stored.
UPDATE "units" SET "status" = 'VACANT' WHERE "status" = 'OCCUPIED';

-- Attachments can now belong to a lease: still exactly one parent.
ALTER TABLE "attachments" DROP CONSTRAINT "attachments_one_parent_check";
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_one_parent_check" CHECK (num_nonnulls("propertyId", "unitId", "leaseId") = 1);

-- Prisma can't express these value rules; the API validates them too.
ALTER TABLE "leases" ADD CONSTRAINT "leases_due_day_check" CHECK ("dueDay" BETWEEN 1 AND 28);
ALTER TABLE "leases" ADD CONSTRAINT "leases_dates_check" CHECK ("endDate" IS NULL OR "endDate" >= "startDate");
ALTER TABLE "stays" ADD CONSTRAINT "stays_dates_check" CHECK ("checkOut" > "checkIn");
