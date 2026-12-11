import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  makeProperty,
  makeUnit,
} from "@/features/rentals/property/test-fixtures/propertyFixtures";
import { makeTenantListItem } from "@/features/rentals/tenant/test-fixtures/tenantFixtures";
import {
  makeMaintenancePerson,
  makeMaintenanceRequest,
} from "../test-fixtures/maintenanceFixtures";
import type {
  IMaintenancePerson,
  IMaintenancePersonPayload,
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
let people: IMaintenancePerson[] = [];

// Saves like the API would: the new contact joins the list, then onSuccess.
const createPerson = vi.fn(
  (
    payload: IMaintenancePersonPayload,
    { onSuccess }: { onSuccess: (person: IMaintenancePerson) => void },
  ) => {
    const saved = makeMaintenancePerson({ id: "person-9", ...payload });
    people = [...people, saved];
    onSuccess(saved);
  },
);

vi.mock("../hooks/useMaintenancePeople", () => ({
  useMaintenancePeople: () => ({ people, isPeopleLoading: false }),
}));
vi.mock("../hooks/useCreateMaintenancePerson", () => ({
  useCreateMaintenancePerson: () => ({ createPerson, isCreatingPerson: false }),
}));
vi.mock("../hooks/useUpdateMaintenancePerson", () => ({
  useUpdateMaintenancePerson: () => ({
    updatePerson: vi.fn(),
    isUpdatingPerson: false,
  }),
}));
vi.mock("@/features/rentals/tenant/hooks/useTenants", () => ({
  useTenants: () => ({
    tenants: [makeTenantListItem()],
    isTenantsLoading: false,
  }),
}));
vi.mock("@/features/rentals/property/hooks/useProperties", () => ({
  useProperties: () => ({
    properties: [makeProperty({ units: [makeUnit()] })],
    isPropertiesLoading: false,
  }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

describe("RequestFormDialog", () => {
  beforeEach(() => {
    people = [
      makeMaintenancePerson(),
      makeMaintenancePerson({ id: "person-2", name: "Rey", isActive: false }),
    ];
  });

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

  it("should not show the contacts note when someone can be assigned", () => {
    render(<RequestFormDialog open onClose={vi.fn()} />);

    expect(screen.getByLabelText("Assigned to")).not.toHaveAttribute(
      "aria-describedby",
    );
    expect(screen.queryByText(/repair contacts/)).not.toBeInTheDocument();
  });

  it("should offer to add a contact when there are none", () => {
    people = [];

    render(<RequestFormDialog open onClose={vi.fn()} />);

    expect(screen.getByLabelText("Assigned to")).toHaveAccessibleDescription(
      /No repair contacts yet\. Add a contact to assign this repair now/,
    );
  });

  it("should assign a contact added from the note", () => {
    people = [];
    render(<RequestFormDialog open onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Add a contact" }));
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Jun Dela Cruz" },
    });
    fireEvent.change(screen.getByLabelText("Phone"), {
      target: { value: "0917 123 4567" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add person" }));

    expect(createPerson).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Jun Dela Cruz" }),
      expect.anything(),
    );
    expect(screen.getByLabelText("Assigned to")).toHaveValue("person-9");
  });

  it("should say when every contact is inactive", () => {
    people = [makeMaintenancePerson({ isActive: false })];

    render(<RequestFormDialog open onClose={vi.fn()} />);

    expect(screen.getByLabelText("Assigned to")).toHaveAccessibleDescription(
      /All your repair contacts are inactive\./,
    );
  });
});
