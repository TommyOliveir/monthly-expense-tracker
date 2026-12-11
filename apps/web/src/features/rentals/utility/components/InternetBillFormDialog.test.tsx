import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { IInternetBillPayload } from "../types/utility";
import { makeInternetRow } from "../test-fixtures/utilityFixtures";
import { InternetBillFormDialog } from "./InternetBillFormDialog";

const saveInternetBill = vi.fn<(payload: IInternetBillPayload) => void>();

vi.mock("../hooks/useSaveInternetBill", () => ({
  useSaveInternetBill: () => ({
    saveInternetBill,
    isSavingInternetBill: false,
  }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

function renderDialog(row = makeInternetRow()) {
  render(
    <InternetBillFormDialog
      open
      onClose={vi.fn()}
      row={row}
      month={{ year: 2027, month: 3 }}
      suggestedBilledOn="2027-03-31T00:00:00.000Z"
    />,
  );
}

describe("InternetBillFormDialog", () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  it("should send last month's amount for the unit and month", () => {
    vi.useFakeTimers({
      now: new Date("2027-04-02T02:00:00Z"),
      toFake: ["Date"],
    });
    renderDialog();

    expect(screen.getByLabelText("Amount for the month")).toHaveValue("1299");
    fireEvent.click(screen.getByRole("button", { name: "Save and bill" }));

    expect(saveInternetBill).toHaveBeenCalledWith(
      {
        billedOn: "2027-03-31",
        amount: 1299,
        dueDate: "2027-04-05",
        year: 2027,
        month: 3,
        unitId: "unit-1",
      },
      expect.anything(),
    );
  });

  it("should move the due date with the bill day until one is picked", () => {
    renderDialog();
    const dueOn = screen.getByLabelText("Due on");

    expect(dueOn).toHaveValue("2027-04-05");

    fireEvent.change(screen.getByLabelText("Billed on"), {
      target: { value: "2027-03-03" },
    });
    expect(dueOn).toHaveValue("2027-03-05");

    fireEvent.change(dueOn, { target: { value: "2027-03-20" } });
    fireEvent.change(screen.getByLabelText("Billed on"), {
      target: { value: "2027-03-31" },
    });
    expect(dueOn).toHaveValue("2027-03-20");
  });

  it("should not send a bill without an amount", () => {
    renderDialog(makeInternetRow({ suggestedAmount: null }));

    fireEvent.click(screen.getByRole("button", { name: "Save and bill" }));

    expect(saveInternetBill).not.toHaveBeenCalled();
  });

  it("should say the bill isn't charged without a lease", () => {
    renderDialog(makeInternetRow({ lease: null }));

    expect(
      screen.getByText(/No lease covers this unit on that day/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Save bill" }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Due on")).not.toBeInTheDocument();
  });

  it("should start a departing tenant's bill on their last day", () => {
    renderDialog(
      makeInternetRow({
        lease: {
          id: "lease-1",
          dueDay: 5,
          tenant: { id: "tenant-1", fullName: "Maria Santos" },
          lastDay: "2027-03-15T00:00:00.000Z",
        },
      }),
    );

    expect(screen.getByLabelText("Billed on")).toHaveValue("2027-03-15");
    expect(
      screen.getByRole("button", { name: "Save and bill" }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Billed on"), {
      target: { value: "2027-03-20" },
    });

    expect(
      screen.getByText(/Maria Santos's lease ended on Mar 15, 2027/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Save bill" }),
    ).toBeInTheDocument();
  });
});
