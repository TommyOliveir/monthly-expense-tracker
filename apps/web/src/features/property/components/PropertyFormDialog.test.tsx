import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/shared/api/client";
import { PropertyFormDialog } from "./PropertyFormDialog";
import type { IProperty, IPropertyPayload } from "../types/property";
import { makeProperty } from "../test-fixtures/propertyFixtures";

interface IMutationCallbacks {
  onSuccess?: (property: IProperty) => void;
  onError?: (error: Error) => void;
}

const createProperty =
  vi.fn<(payload: IPropertyPayload, callbacks: IMutationCallbacks) => void>();
const updateProperty =
  vi.fn<
    (
      variables: { id: string; payload: IPropertyPayload },
      callbacks: IMutationCallbacks,
    ) => void
  >();

vi.mock("../hooks/useCreateProperty", () => ({
  useCreateProperty: () => ({ createProperty, isCreatingProperty: false }),
}));
vi.mock("../hooks/useUpdateProperty", () => ({
  useUpdateProperty: () => ({ updateProperty, isUpdatingProperty: false }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

function renderDialog(property?: IProperty) {
  const onClose = vi.fn();
  const onSaved = vi.fn();
  render(
    <PropertyFormDialog
      open
      onClose={onClose}
      onSaved={onSaved}
      property={property}
    />,
  );
  return { onClose, onSaved };
}

describe("PropertyFormDialog", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should start in Iloilo City with an empty name", () => {
    renderDialog();

    expect(screen.getByLabelText("Name")).toHaveValue("");
    expect(screen.getByLabelText("City")).toHaveValue("Iloilo City");
    expect(screen.getByLabelText("Province")).toHaveValue("Iloilo");
  });

  it("should show errors and not save when required fields are empty", () => {
    renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Add property" }));

    expect(
      screen.getByText("Give the property a name, like the building's."),
    ).toBeInTheDocument();
    expect(screen.getByText("Enter the street address.")).toBeInTheDocument();
    expect(createProperty).not.toHaveBeenCalled();
  });

  it("should create the property and report it once saved", () => {
    const { onClose, onSaved } = renderDialog();
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Lafayette Park Square" },
    });
    fireEvent.change(screen.getByLabelText("Street address"), {
      target: { value: "Megaworld Blvd" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Add property" }));

    expect(createProperty).toHaveBeenCalledWith(
      {
        name: "Lafayette Park Square",
        type: "CONDO",
        addressLine: "Megaworld Blvd",
        barangay: null,
        city: "Iloilo City",
        province: "Iloilo",
        notes: null,
      },
      expect.any(Object),
    );
    const saved = makeProperty();
    act(() => createProperty.mock.calls[0][1].onSuccess?.(saved));
    expect(onSaved).toHaveBeenCalledWith(saved);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("should update an existing property and keep the dialog open on errors", () => {
    const property = makeProperty();
    const { onClose } = renderDialog(property);
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Lafayette Park Square 2" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    act(() =>
      updateProperty.mock.calls[0][1].onError?.(
        new ApiError(409, "You already have a property with that name."),
      ),
    );

    expect(updateProperty.mock.calls[0][0]).toMatchObject({
      id: property.id,
      payload: { name: "Lafayette Park Square 2", barangay: "San Rafael" },
    });
    expect(
      screen.getByText(/You already have a property with that name\./),
    ).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });
});
