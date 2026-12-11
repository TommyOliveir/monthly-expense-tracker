import type { Metadata } from "next";
import { TenantDetailScreen } from "@/features/rentals/tenant/components/TenantDetailScreen";

export const metadata: Metadata = {
  title: "Tenant",
};

const TenantPage = async ({ params }: PageProps<"/tenants/[tenantId]">) => {
  const { tenantId } = await params;

  return <TenantDetailScreen tenantId={tenantId} type="TENANT" />;
};

export default TenantPage;
