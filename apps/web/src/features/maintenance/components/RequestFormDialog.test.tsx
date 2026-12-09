import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  makeProperty,
  makeUnit,
} from "@/features/property/test-fixtures/propertyFixtures";
import { makeTenantListItem } from "@/features/tenant/test-fixtures/tenantFixtures";
import {
  makeMaintenancePerson,
  makeMaintenanceRequest,
} from "../test-fixtures/maintenanceFixtures";
import type {
  IMaintenanceRequestPayload,
  IUpdateMaintenanceRequestPayload,
} from "../types/maintenance";
import { RequestFormDialog } from "./RequestFormDialog";

const createRequest = vi.fn<(payload: IMaintenanceRequestPayload) => void>();
const updateRequest =
  vi.fn<
    (variables: {
      id: string;
      payload: IUpdateMaintenanceRequestPayload;
    }) => void
  >();

vi.mock("../hooks/useCreateMaintenanceRequest", () => ({
  useCreateMaintenanceRequest: () => ({
    createRequest,
    isCreatingRequest: false,
  }),
}));
vi.mock("../hooks/useUpdateMaintenanceRequest", () => ({
  useUpdateMaintenanceRequest: () => ({
    updateRequest,
    isUpdatingRequest: false,
  }),
}));
vi.mock("../hooks/useMaintenancePeople", () => ({
  useMaintenancePeople: () => ({
    people: [
      makeMaintenancePerson(),
      makeMaintenancePerson({ id: "person-2", name: "Rey", isActive: false }),
    ],
    isPeopleLoading: false,
  }),
}));
vi.mock("@/features/tenant/hooks/useTenants", () => ({
  useTenants: () => ({
    tenants: [makeTenantListItem()],
    isTenantsLoading: false,
  }),
}));
vi.mock("@/features/property/hooks/useProperties", () => ({
  useProperties: () => ({
    properties: [makeProperty({ units: [makeUnit()] })],
    isPropertiesLoading: false,
  }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

describe("RequestFormDialog", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should report a repair on the filtered unit", () => {
    render(<RequestFormDialog open onClose={vi.fn()} unitId="unit-1" />);

    fireEvent.change(screen.getByLabelText("What needs fixing"), {
      target: { value: "Aircon not cooling" },
    });
    fireEvent.change(screen.getByLabelText("Assigned to"), {
      target: { value: "person-1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add request" }));

    expect(createRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        unitId: "unit-1",
        title: "Aircon not cooling",
        assigneeId: "person-1",
      }),
      expect.anything(),
    );
  });

  it("should only offer active people for new work", () => {
    render(<RequestFormDialog open onClose={vi.fn()} />);

    expect(
      screen.queryByRole("option", { name: /Rey/ }),
    ).not.toBeInTheDocument();
  });

  it("should keep an inactive assignee on a request they already have", () => {
    render(
      <RequestFormDialog
        open
        onClose={vi.fn()}
        request={makeMaintenanceRequest({
          assignee: {
            id: "person-2",
            name: "Rey",
            phone: "0917",
            trade: "PLUMBER",
          },
        })}
      />,
    );

    expect(screen.getByLabelText("Assigned to")).toHaveValue("person-2");
  });

  it("should not send the unit when editing", () => {
    render(
      <RequestFormDialog
        open
        onClose={vi.fn()}
        request={makeMaintenanceRequest()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(updateRequest).toHaveBeenCalledWith(
      {
        id: "request-1",
        payload: expect.not.objectContaining({ unitId: expect.anything() }),
      },
      expect.anything(),
    );
  });
});
