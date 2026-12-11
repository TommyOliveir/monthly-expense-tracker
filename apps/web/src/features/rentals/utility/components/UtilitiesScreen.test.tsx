import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { IInternetMonth, IMeterMonth } from "../types/utility";
import {
  makeInternetEntry,
  makeInternetRow,
  makeMeterReading,
  makeMeterRow,
} from "../test-fixtures/utilityFixtures";
import { UtilitiesScreen } from "./UtilitiesScreen";

const meterState = vi.hoisted(() => ({
  meterMonth: undefined as IMeterMonth | undefined,
  internetMonth: undefined as IInternetMonth | undefined,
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
vi.mock("../hooks/useInternetBills", () => ({
  useInternetBills: () => ({
    internetMonth: meterState.internetMonth,
    isInternetBillsLoading: false,
    internetBillsError: null,
    refetchInternetBills: vi.fn(),
  }),
}));
vi.mock("../hooks/useDeleteInternetBill", () => ({
  useDeleteInternetBill: () => ({
    deleteInternetBill: vi.fn(),
    isDeletingInternetBill: false,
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

function internetMonth(rows: IInternetMonth["rows"]) {
  return {
    year: 2027,
    month: 3,
    suggestedBilledOn: "2027-03-31T00:00:00.000Z",
    rows,
  } satisfies IInternetMonth;
}

describe("UtilitiesScreen", () => {
  afterEach(() => {
    meterState.meterMonth = undefined;
    meterState.internetMonth = undefined;
    vi.useRealTimers();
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
    expect(screen.getByText("1 bill")).toBeInTheDocument();
  });

  it("should list internet bills and count them in the month's totals", () => {
    meterState.meterMonth = meterMonth([]);
    meterState.internetMonth = internetMonth([
      makeInternetRow({
        entry: makeInternetEntry(),
        bill: {
          id: "charge-2",
          dueDate: "2027-04-05T00:00:00.000Z",
          amountDue: 1299,
          amountPaid: 0,
          balance: 1299,
          status: "UNPAID",
        },
      }),
      makeInternetRow({
        unit: {
          id: "unit-2",
          label: "Room 2",
          property: { id: "property-1", name: "Jaro Boarding House" },
        },
      }),
    ]);

    render(<UtilitiesScreen />);

    const internet = screen.getByRole("region", { name: "Internet" });
    expect(within(internet).getByText("Unpaid")).toBeInTheDocument();
    expect(
      within(internet).getByRole("button", {
        name: "Enter bill for internet, unit Room 2",
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("₱1,299.00")).toHaveLength(2);
    expect(screen.getByText("1 bill")).toBeInTheDocument();
    expect(
      screen.queryByText(/Nothing to bill this month/),
    ).not.toBeInTheDocument();
  });

  it("should name a tenant who moved out and when their lease ended", () => {
    vi.useFakeTimers({
      now: new Date("2027-03-31T02:00:00Z"),
      toFake: ["Date"],
    });
    meterState.meterMonth = meterMonth([
      makeMeterRow({
        lease: {
          id: "lease-1",
          dueDay: 5,
          tenant: { id: "tenant-1", fullName: "Maria Santos" },
          lastDay: "2027-03-15T00:00:00.000Z",
        },
      }),
    ]);

    render(<UtilitiesScreen />);

    expect(
      screen.getByRole("link", { name: "Maria Santos" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/lease ended Mar 15, 2027/)).toBeInTheDocument();
  });

  it("should explain when a unit shows up when there is nothing to bill", () => {
    meterState.meterMonth = meterMonth([]);
    meterState.internetMonth = internetMonth([]);

    render(<UtilitiesScreen />);

    expect(screen.getByText(/Nothing to bill this month/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Properties" })).toHaveAttribute(
      "href",
      "/properties",
    );
  });
});
