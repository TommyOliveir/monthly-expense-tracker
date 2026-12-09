import type { Metadata } from "next";
import { TenantDetailScreen } from "@/features/tenant/components/TenantDetailScreen";

export const metadata: Metadata = {
  title: "Tenant · IPON Ledger",
};

const TenantPage = async ({ params }: PageProps<"/tenants/[tenantId]">) => {
  const { tenantId } = await params;

  return <TenantDetailScreen tenantId={tenantId} />;
};

export default TenantPage;
