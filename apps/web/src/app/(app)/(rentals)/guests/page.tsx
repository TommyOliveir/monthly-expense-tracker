import type { Metadata } from "next";
import { TenantsScreen } from "@/features/rentals/tenant/components/TenantsScreen";

export const metadata: Metadata = {
  title: "Guests",
};

const GuestsPage = () => {
  return <TenantsScreen type="GUEST" />;
};

export default GuestsPage;
