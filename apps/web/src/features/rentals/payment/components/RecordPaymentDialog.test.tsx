import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { makeCharge, makePayment } from "../test-fixtures/paymentFixtures";
import type { IPayment, IPaymentPayload } from "../types/payment";
import { RecordPaymentDialog } from "./RecordPaymentDialog";

interface IRecordCallbacks {
  onSuccess?: (result: {
    payment: IPayment;
    receiptError: Error | null;
  }) => void;
}

const recordPayment = vi.fn<
  (
    variables: {
      chargeId: string;
      payload: IPaymentPayload;
      receipt: File | null;
    },
    callbacks: IRecordCallbacks,
  ) => void
>();

vi.mock("../hooks/useRecordPayment", () => ({
  useRecordPayment: () => ({ recordPayment, isRecordingPayment: false }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), warning: vi.fn() } }));

function renderDialog() {
  const onClose = vi.fn();
  render(
    <RecordPaymentDialog
      open
      onClose={onClose}
      charge={makeCharge({ amountPaid: 5000, balance: 13000 })}
    />,
  );
  return { onClose };
}

describe("RecordPaymentDialog", () => {
  beforeEach(() => {
    vi.useFakeTimers({
      now: new Date("2027-03-10T02:00:00Z"),
      toFake: ["Date"],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("should start with the balance paid today", () => {
    renderDialog();

    expect(screen.getByLabelText("Amount")).toHaveValue("13000");
    expect(screen.getByLabelText("Paid on")).toHaveValue("2027-03-10");
  });

  it("should record a GCash payment with its reference", () => {
    renderDialog();
    fireEvent.change(screen.getByLabelText("Amount"), {
      target: { value: "5,000" },
    });
    fireEvent.change(screen.getByLabelText("Method"), {
      target: { value: "GCASH" },
    });
    fireEvent.change(screen.getByLabelText("Reference (optional)"), {
      target: { value: "1234 567 890" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Record payment" }));

    expect(recordPayment).toHaveBeenCalledWith(
      {
        chargeId: "charge-1",
        payload: {
          amount: 5000,
          paidOn: "2027-03-10",
          method: "GCASH",
          reference: "1234 567 890",
          notes: null,
        },
        receipt: null,
      },
      expect.anything(),
    );
  });

  it("should not save more than the balance", () => {
    renderDialog();
    fireEvent.change(screen.getByLabelText("Amount"), {
      target: { value: "20000" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Record payment" }));

    expect(
      screen.getByText("That's more than the ₱13,000.00 balance."),
    ).toBeInTheDocument();
    expect(recordPayment).not.toHaveBeenCalled();
  });

  it("should warn when the receipt didn't upload but still close", () => {
    const { onClose } = renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "Record payment" }));

    act(() =>
      recordPayment.mock.calls[0][1].onSuccess?.({
        payment: makePayment(),
        receiptError: new Error("R2 is down"),
      }),
    );

    expect(toast.warning).toHaveBeenCalledWith(
      "Payment recorded, but the receipt didn't upload.",
      expect.anything(),
    );
    expect(onClose).toHaveBeenCalled();
  });
});
