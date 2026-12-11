import type { Metadata } from "next";
import { TenantDetailScreen } from "@/features/rentals/tenant/components/TenantDetailScreen";

export const metadata: Metadata = {
  title: "Guest",
};

const GuestPage = async ({ params }: PageProps<"/guests/[guestId]">) => {
  const { guestId } = await params;

  return <TenantDetailScreen tenantId={guestId} type="GUEST" />;
};

export default GuestPage;
