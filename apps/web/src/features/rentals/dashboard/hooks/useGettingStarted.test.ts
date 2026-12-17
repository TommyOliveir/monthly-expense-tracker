import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { IProperty } from "@/features/rentals/property/types/property";
import { makeProperty } from "@/features/rentals/property/test-fixtures/propertyFixtures";
import { useGettingStarted } from "./useGettingStarted";

const lists = vi.hoisted(() => ({
  properties: [] as IProperty[],
  isPropertiesLoading: false,
  propertiesError: null as Error | null,
  paymentCount: 0,
}));

vi.mock("@/features/rentals/property/hooks/useProperties", () => ({
  useProperties: () => ({
    properties: lists.properties,
    isPropertiesLoading: lists.isPropertiesLoading,
    propertiesError: lists.propertiesError,
  }),
}));
vi.mock("@/features/rentals/payment/hooks/useRecentPayments", () => ({
  useRecentPayments: () => ({
    recentPayments: Array.from({ length: lists.paymentCount }, (_, index) => ({
      id: `payment-${index}`,
    })),
    isRecentPaymentsLoading: false,
    recentPaymentsError: null,
  }),
}));

describe("useGettingStarted", () => {
  afterEach(() => {
    lists.properties = [];
    lists.isPropertiesLoading = false;
    lists.propertiesError = null;
    lists.paymentCount = 0;
  });

  it("should give a new owner the checklist", () => {
    lists.properties = [makeProperty()];
    const { result } = renderHook(() => useGettingStarted());

    expect(
      result.current.gettingStartedSteps?.map((step) => step.isDone),
    ).toEqual([true, true, false, false]);
  });

  it("should hide the checklist once a payment is recorded", () => {
    lists.paymentCount = 1;
    const { result } = renderHook(() => useGettingStarted());

    expect(result.current.gettingStartedSteps).toBeNull();
  });

  it("should hide the checklist while loading or after an error", () => {
    lists.isPropertiesLoading = true;
    expect(
      renderHook(() => useGettingStarted()).result.current.gettingStartedSteps,
    ).toBeNull();

    lists.isPropertiesLoading = false;
    lists.propertiesError = new Error("Network down");
    expect(
      renderHook(() => useGettingStarted()).result.current.gettingStartedSteps,
    ).toBeNull();
  });
});
