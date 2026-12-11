import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/shared/api/client";
import type { TenantType } from "@/features/rentals/shared/types/booking";
import type {
  ICreateTenantPayload,
  ITenant,
  ITenantPayload,
} from "../types/tenant";
import { makeTenant } from "../test-fixtures/tenantFixtures";
import { TenantFormDialog } from "./TenantFormDialog";

interface IMutationCallbacks {
  onSuccess?: (tenant: ITenant) => void;
  onError?: (error: Error) => void;
}

const createTenant =
  vi.fn<
    (payload: ICreateTenantPayload, callbacks: IMutationCallbacks) => void
  >();
const updateTenant =
  vi.fn<
    (
      variables: { id: string; payload: ITenantPayload },
      callbacks: IMutationCallbacks,
    ) => void
  >();

vi.mock("../hooks/useCreateTenant", () => ({
  useCreateTenant: () => ({ createTenant, isCreatingTenant: false }),
}));
vi.mock("../hooks/useUpdateTenant", () => ({
  useUpdateTenant: () => ({ updateTenant, isUpdatingTenant: false }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

function renderDialog(tenant?: ITenant, type: TenantType = "TENANT") {
  const onClose = vi.fn();
  const onSaved = vi.fn();
  render(
    <TenantFormDialog
      open
      onClose={onClose}
      onSaved={onSaved}
      type={type}
      tenant={tenant}
    />,
  );
  return { onClose, onSaved };
}

describe("TenantFormDialog", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should show errors and not save when the name and phone are empty", () => {
    renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Add tenant" }));

    expect(screen.getByText("Enter their full name.")).toBeInTheDocument();
    expect(screen.getByText("Enter a phone number.")).toBeInTheDocument();
    expect(createTenant).not.toHaveBeenCalled();
  });

  it("should create the tenant and report it once saved", () => {
    const { onClose, onSaved } = renderDialog();
    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Maria Dela Cruz" },
    });
    fireEvent.change(screen.getByLabelText("Phone"), {
      target: { value: "0917 123 4567" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Add tenant" }));

    expect(createTenant).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "TENANT",
        fullName: "Maria Dela Cruz",
        phone: "0917 123 4567",
        govIdType: null,
      }),
      expect.anything(),
    );
    const saved = makeTenant();
    act(() => createTenant.mock.calls[0][1].onSuccess?.(saved));
    expect(onSaved).toHaveBeenCalledWith(saved);
    expect(onClose).toHaveBeenCalled();
  });

  it("should add a guest from the Guests page", () => {
    renderDialog(undefined, "GUEST");
    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "Juan Santos" },
    });
    fireEvent.change(screen.getByLabelText("Phone"), {
      target: { value: "0917 123 4567" },
    });

    expect(
      screen.getByRole("heading", { name: "Add a guest" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Add guest" }));

    expect(createTenant).toHaveBeenCalledWith(
      expect.objectContaining({ type: "GUEST", fullName: "Juan Santos" }),
      expect.anything(),
    );
  });

  it("should keep the dialog open and show the server's error", () => {
    const { onClose } = renderDialog(makeTenant());

    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    const callbacks = updateTenant.mock.calls[0][1];
    act(() => callbacks.onError?.(new ApiError(500, "Server is down")));

    expect(screen.getByText(/Couldn't save the tenant/)).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });
});
