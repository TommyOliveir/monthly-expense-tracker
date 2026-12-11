import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/shared/api/client";
import { formatCurrency } from "@/shared/lib/format";
import {
  getCurrentYearMonth,
  toLocalDateInputValue,
} from "@/shared/lib/yearMonth";
import type { CurrencyCode } from "@/features/budget-tracker/currency/currencies";
import { makeCategory } from "@/features/budget-tracker/category/test-fixtures/categoryFixtures";
import { AddExpenseDialog } from "./AddExpenseDialog";
import type { ICreateExpensePayload } from "../types/expense";

interface IMutationCallbacks {
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
}

const createExpense =
  vi.fn<
    (payload: ICreateExpensePayload, callbacks: IMutationCallbacks) => void
  >();
let isCreatingExpense = false;
const playCoin = vi.fn();
const toastSuccess = vi.fn();

vi.mock("../hooks/useCreateExpense", () => ({
  useCreateExpense: () => ({ createExpense, isCreatingExpense }),
}));
vi.mock("../hooks/useCoinSound", () => ({
  useCoinSound: () => ({ playCoin }),
}));
vi.mock("sonner", () => ({
  toast: { success: (...args: unknown[]) => toastSuccess(...args) },
}));
vi.mock(
  "@/features/budget-tracker/category/components/ManageCategoriesDialog",
  () => ({
    ManageCategoriesDialog: () => null,
  }),
);

const categories = [
  makeCategory({ id: "cat-food", name: "Food" }),
  makeCategory({ id: "cat-rent", name: "Rent" }),
];

function setConnection(isOnline: boolean) {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(isOnline);
  act(() => {
    window.dispatchEvent(new Event(isOnline ? "online" : "offline"));
  });
}

type IAddExpenseDialogProps = Parameters<typeof AddExpenseDialog>[0];

interface IDialogWithCurrencyStateProps extends Omit<
  IAddExpenseDialogProps,
  "currency" | "onCurrencyChange"
> {
  initialCurrency: CurrencyCode;
  onCurrencyChange: (currency: CurrencyCode) => void;
}

// Mirrors the tracker: the dialog reads and writes one app-wide currency.
const DialogWithCurrencyState = ({
  initialCurrency,
  onCurrencyChange,
  ...props
}: IDialogWithCurrencyStateProps) => {
  const [currency, setCurrency] = useState(initialCurrency);

  return (
    <AddExpenseDialog
      {...props}
      currency={currency}
      onCurrencyChange={(next) => {
        onCurrencyChange(next);
        setCurrency(next);
      }}
    />
  );
};

function renderDialog(overrides: Partial<IAddExpenseDialogProps> = {}) {
  const onClose = vi.fn();
  const onRetryCategories = vi.fn();
  render(
    <AddExpenseDialog
      open
      onClose={onClose}
      period={getCurrentYearMonth()}
      currency="PHP"
      onCurrencyChange={vi.fn()}
      categories={categories}
      isCategoriesLoading={false}
      categoriesError={null}
      onRetryCategories={onRetryCategories}
      {...overrides}
    />,
  );
  return {
    onClose,
    onRetryCategories,
    dialog: screen.getByRole("dialog"),
  };
}

describe("AddExpenseDialog", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("offline", () => {
    it("should block saving while offline and keep what the user typed", () => {
      setConnection(false);
      const { dialog } = renderDialog();

      expect(within(dialog).getByText("You're offline")).toBeInTheDocument();
      fireEvent.change(screen.getByLabelText("Amount"), {
        target: { value: "42" },
      });
      fireEvent.change(screen.getByLabelText("Description"), {
        target: { value: "Coffee" },
      });
      const saveButton = screen.getByRole("button", { name: "Save expense" });
      expect(saveButton).toBeDisabled();

      // Enter in a field submits the form even with the button disabled.
      fireEvent.submit(saveButton.closest("form") as HTMLFormElement);
      expect(createExpense).not.toHaveBeenCalled();

      setConnection(true);

      expect(within(dialog).queryByText("You're offline")).toBeNull();
      expect(screen.getByLabelText("Description")).toHaveValue("Coffee");
      fireEvent.click(screen.getByRole("button", { name: "Save expense" }));
      expect(createExpense).toHaveBeenCalledTimes(1);
    });

    it("should say it's waiting when a save is paused by a dropped connection", () => {
      isCreatingExpense = true;
      setConnection(false);
      renderDialog();

      expect(
        screen.getByRole("button", { name: "Waiting for connection…" }),
      ).toBeDisabled();
    });
  });

  beforeEach(() => {
    isCreatingExpense = false;
    createExpense.mockReset();
    playCoin.mockReset();
    toastSuccess.mockReset();
  });

  it("should save a valid expense, then celebrate and close (happy path)", () => {
    const { onClose, dialog } = renderDialog();

    expect(within(dialog).getByText("₱")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Amount"), {
      target: { value: "1,250.50" },
    });
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "Groceries" },
    });
    fireEvent.change(screen.getByLabelText("Category"), {
      target: { value: "cat-rent" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save expense" }));

    expect(createExpense).toHaveBeenCalledTimes(1);
    const [payload, callbacks] = createExpense.mock.calls[0];
    expect(payload).toEqual({
      name: "Groceries",
      amount: 1250.5,
      categoryId: "cat-rent",
      date: toLocalDateInputValue(new Date()),
    });

    callbacks.onSuccess?.();
    expect(playCoin).toHaveBeenCalled();
    expect(toastSuccess).toHaveBeenCalledWith("Expense added", {
      description: "Groceries · ₱1,250.50",
    });
    expect(onClose).toHaveBeenCalled();
  });

  it("should change the app-wide currency from the amount input", async () => {
    const onCurrencyChange = vi.fn();
    render(
      <DialogWithCurrencyState
        open
        onClose={vi.fn()}
        period={getCurrentYearMonth()}
        initialCurrency="PHP"
        onCurrencyChange={onCurrencyChange}
        categories={categories}
        isCategoriesLoading={false}
        categoriesError={null}
        onRetryCategories={vi.fn()}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Currency: Philippine Peso. Change currency",
      }),
    );
    expect(
      await screen.findByText(
        "Changes how amounts are shown. Amounts aren't converted.",
      ),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("menuitemradio", { name: /Hungarian Forint/ }),
    );

    expect(onCurrencyChange).toHaveBeenCalledWith("HUF");
    const dialog = screen.getByRole("dialog", { name: "Add expense" });
    const trigger = within(dialog).getByRole("button", {
      name: "Currency: Hungarian Forint. Change currency",
    });
    expect(trigger).toHaveTextContent("Ft");
    await waitFor(() => expect(screen.getByLabelText("Amount")).toHaveFocus());

    fireEvent.change(screen.getByLabelText("Amount"), {
      target: { value: "1500" },
    });
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "Lunch" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save expense" }));

    const [payload, callbacks] = createExpense.mock.calls[0];
    expect(payload).not.toHaveProperty("currency");
    callbacks.onSuccess?.();
    expect(toastSuccess).toHaveBeenCalledWith("Expense added", {
      description: `Lunch · ${formatCurrency(1500, "HUF")}`,
    });
  });

  it("should default to the first category", () => {
    renderDialog();
    expect(screen.getByLabelText("Category")).toHaveValue("cat-food");
  });

  it("should show field errors and not call the API for invalid input", () => {
    renderDialog();

    fireEvent.click(screen.getByRole("button", { name: "Save expense" }));

    expect(createExpense).not.toHaveBeenCalled();
    expect(screen.getByText("Enter an amount.")).toBeInTheDocument();
    expect(screen.getByText("Describe what you spent on.")).toBeInTheDocument();
    expect(screen.getByLabelText("Amount")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getByLabelText("Amount")).toHaveFocus();
  });

  it("should clear a field error as soon as the user edits that field", () => {
    renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "Save expense" }));

    fireEvent.change(screen.getByLabelText("Amount"), {
      target: { value: "5" },
    });

    expect(screen.queryByText("Enter an amount.")).not.toBeInTheDocument();
    expect(screen.getByText("Describe what you spent on.")).toBeInTheDocument();
  });

  it("should keep the dialog open with the server's reason when saving fails", () => {
    const { onClose } = renderDialog();

    fireEvent.change(screen.getByLabelText("Amount"), {
      target: { value: "20" },
    });
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "Taxi" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save expense" }));

    act(() =>
      createExpense.mock.calls[0][1].onError?.(
        new ApiError(404, "Selected category does not exist."),
      ),
    );

    expect(
      screen.getByText(
        "Couldn't save the expense. Selected category does not exist.",
      ),
    ).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(playCoin).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Description")).toHaveValue("Taxi");
  });

  it("should explain a network failure", () => {
    renderDialog();

    fireEvent.change(screen.getByLabelText("Amount"), {
      target: { value: "20" },
    });
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "Taxi" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save expense" }));
    act(() =>
      createExpense.mock.calls[0][1].onError?.(
        new TypeError("Failed to fetch"),
      ),
    );

    expect(screen.getByText(/Can't reach the server/)).toBeInTheDocument();
  });

  it("should offer a retry when categories fail to load", () => {
    const { onRetryCategories } = renderDialog({
      categories: [],
      categoriesError: "Can't reach the server.",
    });

    expect(screen.getByLabelText("Category")).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetryCategories).toHaveBeenCalled();
  });

  it.each([
    { label: "fail to load", isCategoriesLoading: false, error: "Offline." },
    { label: "are loading", isCategoriesLoading: true, error: null },
  ])(
    "should not open Manage categories while categories $label",
    ({ isCategoriesLoading, error }) => {
      renderDialog({
        categories: [],
        isCategoriesLoading,
        categoriesError: error,
      });

      expect(screen.getByRole("button", { name: "Manage" })).toBeDisabled();
    },
  );

  it("should open Manage categories once categories are loaded", () => {
    renderDialog();

    expect(screen.getByRole("button", { name: "Manage" })).toBeEnabled();
  });
});
