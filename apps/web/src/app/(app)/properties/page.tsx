import type { Metadata } from "next";
import { PropertiesScreen } from "@/features/property/components/PropertiesScreen";

export const metadata: Metadata = {
  title: "Properties · IPON Ledger",
};

const PropertiesPage = () => {
  return <PropertiesScreen />;
};

export default PropertiesPage;
