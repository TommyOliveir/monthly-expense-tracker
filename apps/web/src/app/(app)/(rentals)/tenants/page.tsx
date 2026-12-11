import type { Metadata } from "next";
import { TenantsScreen } from "@/features/rentals/tenant/components/TenantsScreen";

export const metadata: Metadata = {
  title: "Tenants",
};

const TenantsPage = () => {
  return <TenantsScreen type="TENANT" />;
};

export default TenantsPage;
