import type { Metadata } from "next";
import { PropertiesScreen } from "@/features/rentals/property/components/PropertiesScreen";

export const metadata: Metadata = {
  title: "Properties",
};

const PropertiesPage = () => {
  return <PropertiesScreen />;
};

export default PropertiesPage;
