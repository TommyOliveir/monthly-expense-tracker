import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { IProperty } from "@/features/rentals/property/types/property";
import {
  makeProperty,
  makeUnit,
} from "@/features/rentals/property/test-fixtures/propertyFixtures";
import { makeLease } from "../test-fixtures/bookingFixtures";
import type { ILeasePayload, IUpdateLeasePayload } from "../types/booking";
import { LeaseFormDialog } from "./LeaseFormDialog";

const createLease = vi.fn<(payload: ILeasePayload) => void>();
const updateLease =
  vi.fn<(args: { id: string; payload: IUpdateLeasePayload }) => void>();

vi.mock("../hooks/useCreateLease", () => ({
  useCreateLease: () => ({ createLease, isCreatingLease: false }),
}));
vi.mock("../hooks/useUpdateLease", () => ({
  useUpdateLease: () => ({ updateLease, isUpdatingLease: false }),
}));
const updateUnit = vi.fn();
const propertyState = vi.hoisted(() => ({
  properties: [] as IProperty[],
}));

function makeProperties(rent = 18000) {
  return [
    makeProperty({
      units: [
        makeUnit({ defaultMonthlyRent: rent }),
        makeUnit({ id: "unit-2", label: "12C", defaultMonthlyRent: null }),
      ],
    }),
  ];
}

vi.mock("@/features/rentals/property/hooks/useProperties", () => ({
  useProperties: () => ({
    properties: propertyState.properties,
    isPropertiesLoading: false,
  }),
}));
vi.mock("@/features/rentals/property/hooks/useUpdateUnit", () => ({
  useUpdateUnit: () => ({ updateUnit, isUpdatingUnit: false }),
}));
vi.mock("@/features/rentals/property/hooks/useCreateUnit", () => ({
  useCreateUnit: () => ({ createUnit: vi.fn(), isCreatingUnit: false }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

function renderDialog() {
  propertyState.properties = makeProperties();
  return render(<LeaseFormDialog open onClose={vi.fn()} tenantId="tenant-1" />);
}

describe("LeaseFormDialog", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should bill the chosen unit's rent without asking for it", () => {
    renderDialog();

    expect(screen.queryByLabelText("Monthly rent")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Unit"), {
      target: { value: "unit-1" },
    });
    expect(screen.getByText("₱18,000.00")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Add lease" }));

    expect(createLease).toHaveBeenCalledWith(
      expect.objectContaining({
        unitId: "unit-1",
        tenantId: "tenant-1",
        monthlyRent: 18000,
        depositAmount: 36000,
      }),
      expect.anything(),
    );
  });

  it("should not add a lease on a unit without a monthly rent", () => {
    renderDialog();
    fireEvent.change(screen.getByLabelText("Unit"), {
      target: { value: "unit-2" },
    });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "This unit has no monthly rent yet.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Add lease" }));

    expect(createLease).not.toHaveBeenCalled();
  });

  it("should let a running lease change its rent", () => {
    render(
      <LeaseFormDialog
        open
        onClose={vi.fn()}
        tenantId="tenant-1"
        lease={makeLease()}
      />,
    );

    fireEvent.change(screen.getByLabelText("Monthly rent"), {
      target: { value: "19,000" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(updateLease).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({ monthlyRent: 19000 }),
      }),
      expect.anything(),
    );
  });

  it("should open the unit's edit dialog without submitting the lease", () => {
    renderDialog();
    fireEvent.change(screen.getByLabelText("Unit"), {
      target: { value: "unit-1" },
    });

    fireEvent.click(screen.getByRole("button", { name: "edit the unit" }));
    const unitDialog = screen.getByRole("dialog", { name: "Edit unit 12B" });
    fireEvent.click(
      within(unitDialog).getByRole("button", { name: "Save changes" }),
    );

    expect(updateUnit).toHaveBeenCalledWith(
      expect.objectContaining({ id: "unit-1" }),
      expect.anything(),
    );
    expect(createLease).not.toHaveBeenCalled();
  });

  it("should show the unit's new rent once it is changed", () => {
    const { rerender } = renderDialog();
    fireEvent.change(screen.getByLabelText("Unit"), {
      target: { value: "unit-1" },
    });

    propertyState.properties = makeProperties(19500);
    rerender(<LeaseFormDialog open onClose={vi.fn()} tenantId="tenant-1" />);

    expect(screen.getByText("₱19,500.00")).toBeInTheDocument();
  });
});
