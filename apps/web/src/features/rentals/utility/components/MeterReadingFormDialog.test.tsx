import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { IMeterReadingPayload } from "../types/utility";
import { makeMeterRow } from "../test-fixtures/utilityFixtures";
import { MeterReadingFormDialog } from "./MeterReadingFormDialog";

const saveMeterReading = vi.fn<(payload: IMeterReadingPayload) => void>();

vi.mock("../hooks/useSaveMeterReading", () => ({
  useSaveMeterReading: () => ({
    saveMeterReading,
    isSavingMeterReading: false,
  }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

function renderDialog(row = makeMeterRow()) {
  render(
    <MeterReadingFormDialog
      open
      onClose={vi.fn()}
      row={row}
      month={{ year: 2027, month: 3 }}
      suggestedReadOn="2027-03-31T00:00:00.000Z"
    />,
  );
}

describe("MeterReadingFormDialog", () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  it("should show the bill while typing", () => {
    renderDialog();

    expect(
      screen.getByText("Enter both readings and the rate to see the bill."),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Current (kWh)"), {
      target: { value: "1120" },
    });

    expect(screen.getByText(/120 kWh × ₱14\.50 =/)).toBeInTheDocument();
    expect(screen.getByText("₱1,740.00")).toBeInTheDocument();
  });

  it("should send the reading for the unit and month", () => {
    vi.useFakeTimers({
      now: new Date("2027-04-02T02:00:00Z"),
      toFake: ["Date"],
    });
    renderDialog();

    fireEvent.change(screen.getByLabelText("Current (kWh)"), {
      target: { value: "1120" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save and bill" }));

    expect(saveMeterReading).toHaveBeenCalledWith(
      {
        readOn: "2027-03-31",
        previousReading: 1000,
        currentReading: 1120,
        rate: 14.5,
        dueDate: "2027-04-05",
        year: 2027,
        month: 3,
        unitId: "unit-1",
        utility: "ELECTRICITY",
      },
      expect.anything(),
    );
  });

  it("should move the due date with the reading day until one is picked", () => {
    renderDialog();
    const dueOn = screen.getByLabelText("Due on");

    expect(dueOn).toHaveValue("2027-04-05");
    expect(
      screen.getByText(
        "With the next rent. Shows on Payments under April 2027.",
      ),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Read on"), {
      target: { value: "2027-03-03" },
    });
    expect(dueOn).toHaveValue("2027-03-05");

    fireEvent.change(dueOn, { target: { value: "2027-03-20" } });
    fireEvent.change(screen.getByLabelText("Read on"), {
      target: { value: "2027-03-31" },
    });
    expect(dueOn).toHaveValue("2027-03-20");
    expect(
      screen.getByText("Shows on Payments under March 2027."),
    ).toBeInTheDocument();
  });

  it("should say the reading isn't billed without a lease", () => {
    renderDialog(makeMeterRow({ lease: null }));

    expect(
      screen.getByText(/No lease covers this unit on that day/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Save reading" }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Due on")).not.toBeInTheDocument();
  });

  it("should bill a departing tenant only up to their last day", () => {
    vi.useFakeTimers({
      now: new Date("2027-04-02T02:00:00Z"),
      toFake: ["Date"],
    });
    renderDialog(
      makeMeterRow({
        lease: {
          id: "lease-1",
          dueDay: 5,
          tenant: { id: "tenant-1", fullName: "Maria Santos" },
          lastDay: "2027-03-15T00:00:00.000Z",
        },
      }),
    );

    expect(screen.getByLabelText("Read on")).toHaveValue("2027-03-15");
    // The tenant's name is styled apart, so read the whole dialog.
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "Billed to Maria Santos",
    );

    fireEvent.change(screen.getByLabelText("Read on"), {
      target: { value: "2027-03-31" },
    });

    expect(
      screen.getByText(
        "Maria Santos's lease ended on Mar 15, 2027, so a reading dated after that day isn't billed to them.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Due on")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Current (kWh)"), {
      target: { value: "1120" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save reading" }));

    expect(saveMeterReading).toHaveBeenCalledWith(
      expect.not.objectContaining({ dueDate: expect.anything() }),
      expect.anything(),
    );
  });
});
