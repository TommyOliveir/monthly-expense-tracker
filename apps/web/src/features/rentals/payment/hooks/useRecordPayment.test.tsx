import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { uploadAttachmentFile } from "@/features/rentals/attachments/utils/uploadAttachmentFile";
import { recordPayment } from "../api/payment";
import { chargeKeys } from "../queries/chargeKeys";
import { makePayment } from "../test-fixtures/paymentFixtures";
import type { IPaymentPayload } from "../types/payment";
import { useRecordPayment } from "./useRecordPayment";

vi.mock("../api/payment", () => ({ recordPayment: vi.fn() }));
vi.mock("@/features/rentals/attachments/utils/uploadAttachmentFile", () => ({
  uploadAttachmentFile: vi.fn(),
}));

const PAYLOAD: IPaymentPayload = {
  amount: 5000,
  paidOn: "2027-03-06",
  method: "GCASH",
  reference: null,
  notes: null,
};

const receipt = new File(["pixels"], "gcash.jpg", { type: "image/jpeg" });

function renderRecordHook() {
  const queryClient = new QueryClient();
  const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useRecordPayment(), { wrapper });
  return { result, invalidateQueries };
}

describe("useRecordPayment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(recordPayment).mockResolvedValue(makePayment());
  });

  it("should attach the receipt to the new payment", async () => {
    const { result } = renderRecordHook();
    const onSuccess = vi.fn();

    act(() =>
      result.current.recordPayment(
        { chargeId: "charge-1", payload: PAYLOAD, receipt },
        { onSuccess },
      ),
    );

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(uploadAttachmentFile).toHaveBeenCalledWith(
      { kind: "PAYMENT_RECEIPT", parentType: "PAYMENT", parentId: "payment-1" },
      receipt,
    );
  });

  it("should keep the payment when the receipt fails to upload", async () => {
    vi.mocked(uploadAttachmentFile).mockRejectedValue(new Error("R2 is down"));
    const { result, invalidateQueries } = renderRecordHook();
    const onSuccess = vi.fn();

    act(() =>
      result.current.recordPayment(
        { chargeId: "charge-1", payload: PAYLOAD, receipt },
        { onSuccess },
      ),
    );

    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    const [{ receiptError }] = onSuccess.mock.calls[0] as [
      { receiptError: Error | null },
    ];
    expect(receiptError?.message).toBe("R2 is down");
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: chargeKeys.all,
    });
  });
});
