import type { IProperty } from "@/features/rentals/property/types/property";

export interface IGettingStartedStep {
  label: string;
  // Where the owner does this step, and the button that takes them there.
  href: string;
  actionLabel: string;
  isDone: boolean;
}

/**
 * The four steps of a new owner's checklist, ticked from their data. A step
 * also counts as done once a later one is, so an owner whose only lease has
 * ended doesn't see the checklist come back.
 */
export function getGettingStartedSteps(
  properties: IProperty[],
  paymentCount: number,
): IGettingStartedStep[] {
  const units = properties.flatMap((property) => property.units);
  const [firstProperty] = properties;
  const steps = [
    {
      label: "Add your property",
      href: "/properties",
      actionLabel: "Add property",
      isDone: properties.length > 0,
    },
    {
      label: "Add a unit or room",
      href: firstProperty ? `/properties/${firstProperty.id}` : "/properties",
      actionLabel: "Add unit",
      isDone: units.length > 0,
    },
    {
      label: "Add a tenant and their lease",
      href: "/tenants",
      actionLabel: "Add tenant",
      isDone: units.some((unit) => unit.currentBooking || unit.nextBooking),
    },
    {
      label: "Record a payment",
      href: "/payments",
      actionLabel: "Go to Payments",
      isDone: paymentCount > 0,
    },
  ];
  for (let index = steps.length - 2; index >= 0; index -= 1) {
    steps[index].isDone ||= steps[index + 1].isDone;
  }
  return steps;
}
