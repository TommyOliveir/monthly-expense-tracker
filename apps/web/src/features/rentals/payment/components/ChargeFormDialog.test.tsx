import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ChargeParent } from "../types/payment";
import { ChargeFormDialog } from "./ChargeFormDialog";

const createCharge = vi.hoisted(() => vi.fn());

vi.mock("../hooks/useCreateCharge", () => ({
  useCreateCharge: () => ({ createCharge, isCreatingCharge: false }),
}));
vi.mock("../hooks/useUpdateCharge", () => ({
  useUpdateCharge: () => ({ updateCharge: vi.fn(), isUpdatingCharge: false }),
}));
vi.mock("@/features/core/pwa/hooks/useOnlineStatus", () => ({
  useOnlineStatus: () => true,
}));

function renderDialog(parent: ChargeParent) {
  render(<ChargeFormDialog open onClose={vi.fn()} parent={parent} />);
}

describe("ChargeFormDialog", () => {
  it("should talk about rent bills on a lease", () => {
    renderDialog({ leaseId: "lease-1" });

    expect(
      screen.getByText(
        "A bill the tenant pays besides rent: electricity, water, association dues, repairs.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("What it's for")).toHaveAttribute(
      "placeholder",
      "Electricity, March",
    );
  });

  it("should talk about what the guest used on a stay", () => {
    renderDialog({ stayId: "stay-1" });

    expect(
      screen.getByText(
        "Something the guest used besides the stay: drinks, snacks, laundry, damage.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("What it's for")).toHaveAttribute(
      "placeholder",
      "Minibar drinks",
    );

    fireEvent.click(screen.getByRole("button", { name: "Add charge" }));

    expect(
      screen.getByText("Say what it's for, like Minibar drinks."),
    ).toBeInTheDocument();
    expect(createCharge).not.toHaveBeenCalled();
  });
});
