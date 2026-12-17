import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  makeProperty,
  makeUnit,
} from "@/features/rentals/property/test-fixtures/propertyFixtures";
import { useNavGroups } from "./useNavGroups";

const lists = vi.hoisted(() => ({
  isAuthenticated: true,
  enabledFlags: [] as (boolean | undefined)[],
}));

vi.mock("@/features/core/auth/AuthProvider", () => ({
  useAuth: () => ({ isAuthenticated: lists.isAuthenticated }),
}));
vi.mock("@/features/rentals/property/hooks/useProperties", () => ({
  useProperties: ({ enabled }: { enabled?: boolean } = {}) => {
    lists.enabledFlags.push(enabled);
    return {
      properties: [makeProperty({ units: [makeUnit({ hasInternet: true })] })],
    };
  },
}));
vi.mock("@/features/rentals/tenant/hooks/useTenants", () => ({
  useTenants: () => ({ tenants: [] }),
}));
vi.mock("@/features/rentals/maintenance/hooks/useMaintenanceRequests", () => ({
  useMaintenanceRequests: () => ({ requests: [] }),
}));

describe("useNavGroups", () => {
  it("should show the pages the owner's data uses and tuck the rest under More", () => {
    const { result } = renderHook(() => useNavGroups());

    const [rentals] = result.current;
    expect(rentals.items.map((item) => item.label)).toContain("Utilities");
    expect(rentals.moreItems?.map((item) => item.label)).toEqual([
      "Guests",
      "Maintenance",
    ]);
  });

  it("should wait for sign-in before loading the lists", () => {
    lists.isAuthenticated = false;
    lists.enabledFlags = [];

    renderHook(() => useNavGroups());

    expect(lists.enabledFlags).toEqual([false]);
    lists.isAuthenticated = true;
  });
});
