import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { IMeterMonth } from "../types/utility";
import {
  makeMeterReading,
  makeMeterRow,
} from "../test-fixtures/utilityFixtures";
import { UtilitiesScreen } from "./UtilitiesScreen";

const meterState = vi.hoisted(() => ({
  meterMonth: undefined as IMeterMonth | undefined,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/utilities",
  useSearchParams: () => new URLSearchParams("month=2027-03"),
}));
vi.mock("../hooks/useMeterReadings", () => ({
  useMeterReadings: () => ({
    meterMonth: meterState.meterMonth,
    isMeterReadingsLoading: false,
    meterReadingsError: null,
    refetchMeterReadings: vi.fn(),
  }),
}));
vi.mock("../hooks/useDeleteMeterReading", () => ({
  useDeleteMeterReading: () => ({
    deleteMeterReading: vi.fn(),
    isDeletingMeterReading: false,
  }),
}));

function meterMonth(rows: IMeterMonth["rows"]) {
  return {
    year: 2027,
    month: 3,
    suggestedReadOn: "2027-03-31T00:00:00.000Z",
    rows,
  } satisfies IMeterMonth;
}

describe("UtilitiesScreen", () => {
  afterEach(() => {
    meterState.meterMonth = undefined;
  });

  it("should list each property's meters with their bills", () => {
    meterState.meterMonth = meterMonth([
      makeMeterRow({
        reading: makeMeterReading(),
        bill: {
          id: "charge-1",
          dueDate: "2027-04-05T00:00:00.000Z",
          amountDue: 1740,
          amountPaid: 0,
          balance: 1740,
          status: "UNPAID",
        },
      }),
      makeMeterRow({ utility: "WATER", suggestedRate: null }),
    ]);

    render(<UtilitiesScreen />);

    const property = screen.getByRole("region", {
      name: "Jaro Boarding House",
    });
    expect(
      within(property).getByText("1,000 → 1,120 kWh · 120 kWh × ₱14.50"),
    ).toBeInTheDocument();
    expect(within(property).getByText("Unpaid")).toBeInTheDocument();
    expect(
      within(property).getByRole("button", {
        name: "Enter reading for Water, unit Room 1",
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("₱1,740.00")).toHaveLength(2);
    expect(screen.getByText("1 meter")).toBeInTheDocument();
  });

  it("should explain how to add a meter when no unit has one", () => {
    meterState.meterMonth = meterMonth([]);

    render(<UtilitiesScreen />);

    expect(
      screen.getByText(/No unit has its own meter yet/),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Properties" })).toHaveAttribute(
      "href",
      "/properties",
    );
  });
});
