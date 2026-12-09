import type { Metadata } from "next";
import { TenantsScreen } from "@/features/tenant/components/TenantsScreen";

export const metadata: Metadata = {
  title: "Tenants · IPON Ledger",
};

const TenantsPage = () => {
  return <TenantsScreen />;
};

export default TenantsPage;
