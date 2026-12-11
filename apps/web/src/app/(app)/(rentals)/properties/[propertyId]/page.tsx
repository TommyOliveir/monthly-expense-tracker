import type { Metadata } from "next";
import { PropertyDetailScreen } from "@/features/rentals/property/components/PropertyDetailScreen";

export const metadata: Metadata = {
  title: "Property",
};

const PropertyPage = async ({
  params,
}: PageProps<"/properties/[propertyId]">) => {
  const { propertyId } = await params;

  return <PropertyDetailScreen propertyId={propertyId} />;
};

export default PropertyPage;
