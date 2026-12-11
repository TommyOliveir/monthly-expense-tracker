-- CreateEnum
CREATE TYPE "MaintenanceTrade" AS ENUM ('PLUMBER', 'ELECTRICIAN', 'AIRCON', 'CARPENTER', 'PAINTER', 'GENERAL', 'OTHER');

-- CreateEnum
CREATE TYPE "MaintenanceStatus" AS ENUM ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'DONE', 'CANCELLED');

-- CreateEnum
CREATE TYPE "MaintenancePriority" AS ENUM ('LOW', 'NORMAL', 'URGENT');

-- AlterTable
ALTER TABLE "attachments" ADD COLUMN     "maintenanceRequestId" TEXT;

-- CreateTable
CREATE TABLE "maintenance_people" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "trade" "MaintenanceTrade" NOT NULL,
    "notes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "maintenance_people_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "maintenance_requests" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "MaintenanceStatus" NOT NULL DEFAULT 'OPEN',
    "priority" "MaintenancePriority" NOT NULL DEFAULT 'NORMAL',
    "reportedOn" DATE NOT NULL,
    "scheduledOn" DATE,
    "completedOn" DATE,
    "cost" DECIMAL(12,2),
    "costPaidOn" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "tenantId" TEXT,
    "assigneeId" TEXT,
    "chargeId" TEXT,

    CONSTRAINT "maintenance_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "maintenance_people_userId_isActive_idx" ON "maintenance_people"("userId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "maintenance_requests_chargeId_key" ON "maintenance_requests"("chargeId");

-- CreateIndex
CREATE INDEX "maintenance_requests_userId_status_idx" ON "maintenance_requests"("userId", "status");

-- CreateIndex
CREATE INDEX "maintenance_requests_unitId_status_idx" ON "maintenance_requests"("unitId", "status");

-- CreateIndex
CREATE INDEX "maintenance_requests_assigneeId_idx" ON "maintenance_requests"("assigneeId");

-- CreateIndex
CREATE INDEX "attachments_maintenanceRequestId_kind_idx" ON "attachments"("maintenanceRequestId", "kind");

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_maintenanceRequestId_fkey" FOREIGN KEY ("maintenanceRequestId") REFERENCES "maintenance_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_people" ADD CONSTRAINT "maintenance_people_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "maintenance_people"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_chargeId_fkey" FOREIGN KEY ("chargeId") REFERENCES "charges"("id") ON DELETE SET NULL ON UPDATE CASCADE;


ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_cost_check" CHECK ("cost" IS NULL OR "cost" >= 0);
-- A paid date only makes sense with a cost.
ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_cost_paid_check" CHECK ("costPaidOn" IS NULL OR "cost" IS NOT NULL);
ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_completed_check" CHECK (("status" = 'DONE') = ("completedOn" IS NOT NULL));

-- Maintenance requests can carry photos: one more possible parent.
ALTER TABLE "attachments" DROP CONSTRAINT "attachments_one_parent_check";
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_one_parent_check" CHECK (num_nonnulls("propertyId", "unitId", "leaseId", "paymentId", "maintenanceRequestId") = 1);
