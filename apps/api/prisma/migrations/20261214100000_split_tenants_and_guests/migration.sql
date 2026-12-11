-- Tenants rent by the month (leases); guests book short stays. One table, told
-- apart by "type".
-- CreateEnum
CREATE TYPE "TenantType" AS ENUM ('TENANT', 'GUEST');

-- DropIndex
DROP INDEX "tenants_userId_fullName_idx";

-- AlterTable
ALTER TABLE "tenants" ADD COLUMN     "type" "TenantType" NOT NULL DEFAULT 'TENANT';

-- Everyone who only ever booked short stays becomes a guest. Someone with a
-- lease stays a tenant (any stays they had before the split are kept).
UPDATE "tenants" t
SET "type" = 'GUEST'
WHERE EXISTS (SELECT 1 FROM "stays" s WHERE s."tenantId" = t."id")
  AND NOT EXISTS (SELECT 1 FROM "leases" l WHERE l."tenantId" = t."id");

-- CreateIndex
CREATE INDEX "tenants_userId_type_fullName_idx" ON "tenants"("userId", "type", "fullName");
