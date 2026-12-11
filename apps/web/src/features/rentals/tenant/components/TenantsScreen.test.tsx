import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TenantType } from "@/features/rentals/shared/types/booking";
import { TenantsScreen } from "./TenantsScreen";

const useTenants = vi.fn((type?: TenantType) => ({
  tenants: [],
  isTenantsLoading: false,
  tenantsError: null,
  refetchTenants: vi.fn(),
  type,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("../hooks/useTenants", () => ({
  useTenants: (type?: TenantType) => useTenants(type),
}));
vi.mock("../hooks/useCreateTenant", () => ({
  useCreateTenant: () => ({ createTenant: vi.fn(), isCreatingTenant: false }),
}));
vi.mock("../hooks/useUpdateTenant", () => ({
  useUpdateTenant: () => ({ updateTenant: vi.fn(), isUpdatingTenant: false }),
}));

describe("TenantsScreen", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should list only guests on the Guests page", () => {
    render(<TenantsScreen type="GUEST" />);

    expect(useTenants).toHaveBeenCalledWith("GUEST");
    expect(
      screen.getByRole("heading", { level: 1, name: "Guests" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Add your first guest")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add guest" }),
    ).toBeInTheDocument();
  });

  it("should list only tenants on the Tenants page", () => {
    render(<TenantsScreen type="TENANT" />);

    expect(useTenants).toHaveBeenCalledWith("TENANT");
    expect(
      screen.getByRole("heading", { level: 1, name: "Tenants" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Add your first tenant")).toBeInTheDocument();
  });
});
