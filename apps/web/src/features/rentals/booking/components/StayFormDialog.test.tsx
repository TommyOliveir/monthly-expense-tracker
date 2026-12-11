import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  makeProperty,
  makeUnit,
} from "@/features/rentals/property/test-fixtures/propertyFixtures";
import type { IStayPayload } from "../types/booking";
import { StayFormDialog } from "./StayFormDialog";

const createStay = vi.fn<(payload: IStayPayload) => void>();

vi.mock("../hooks/useCreateStay", () => ({
  useCreateStay: () => ({ createStay, isCreatingStay: false }),
}));
vi.mock("../hooks/useUpdateStay", () => ({
  useUpdateStay: () => ({ updateStay: vi.fn(), isUpdatingStay: false }),
}));
vi.mock("@/features/rentals/property/hooks/useProperties", () => ({
  useProperties: () => ({
    properties: [
      makeProperty({
        units: [
          makeUnit({ defaultNightlyRate: 2500 }),
          makeUnit({ id: "unit-2", label: "12C", defaultNightlyRate: 3000 }),
          makeUnit({ id: "unit-3", label: "12D", defaultNightlyRate: null }),
        ],
      }),
    ],
    isPropertiesLoading: false,
  }),
}));
vi.mock("@/features/rentals/property/hooks/useUpdateUnit", () => ({
  useUpdateUnit: () => ({ updateUnit: vi.fn(), isUpdatingUnit: false }),
}));
vi.mock("@/features/rentals/property/hooks/useCreateUnit", () => ({
  useCreateUnit: () => ({ createUnit: vi.fn(), isCreatingUnit: false }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

function renderDialog() {
  render(<StayFormDialog open onClose={vi.fn()} tenantId="tenant-1" />);
}

function fillDates(checkIn: string, checkOut: string) {
  fireEvent.change(screen.getByLabelText("Check-in"), {
    target: { value: checkIn },
  });
  fireEvent.change(screen.getByLabelText("Check-out"), {
    target: { value: checkOut },
  });
}

describe("StayFormDialog", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should fill in the unit's nightly rate and show the total", () => {
    renderDialog();
    fillDates("2027-02-12", "2027-02-15");

    fireEvent.change(screen.getByLabelText("Unit"), {
      target: { value: "unit-1" },
    });

    expect(screen.getByText("₱2,500.00")).toBeInTheDocument();
    expect(screen.getByText("3 nights · ₱7,500.00 total")).toBeInTheDocument();
  });

  it("should book the stay for the tenant", () => {
    renderDialog();
    fillDates("2027-02-12", "2027-02-13");
    fireEvent.change(screen.getByLabelText("Unit"), {
      target: { value: "unit-1" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Book stay" }));

    expect(createStay).toHaveBeenCalledWith(
      expect.objectContaining({
        unitId: "unit-1",
        tenantId: "tenant-1",
        checkIn: "2027-02-12",
        checkOut: "2027-02-13",
        nightlyRate: 2500,
        cleaningFee: 0,
      }),
      expect.anything(),
    );
  });

  it("should show the chosen unit's rate instead of asking for one", () => {
    renderDialog();
    const unit = screen.getByLabelText("Unit");

    expect(screen.queryByLabelText("Nightly rate")).not.toBeInTheDocument();
    expect(
      screen.getByText("Shows once you choose a unit."),
    ).toBeInTheDocument();

    fireEvent.change(unit, { target: { value: "unit-2" } });
    expect(screen.getByText("₱3,000.00")).toBeInTheDocument();

    fireEvent.change(unit, { target: { value: "unit-1" } });
    expect(screen.getByText("₱2,500.00")).toBeInTheDocument();
  });

  it("should not book a unit without a nightly rate", () => {
    renderDialog();
    fillDates("2027-02-12", "2027-02-13");
    fireEvent.change(screen.getByLabelText("Unit"), {
      target: { value: "unit-3" },
    });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "This unit has no nightly rate yet.",
    );
    expect(
      screen.getByRole("button", { name: "edit the unit" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Book stay" }));

    expect(createStay).not.toHaveBeenCalled();
  });
});
