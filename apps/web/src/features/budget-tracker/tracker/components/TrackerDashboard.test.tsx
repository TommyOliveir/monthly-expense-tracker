import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/shared/api/client";
import type { IYearMonth } from "@/shared/lib/yearMonth";
import { SLOW_LOAD_HINT_DELAY_MS } from "@/shared/hooks/useSlowLoadHint";
import type { IBudgetSummary } from "@/features/budget-tracker/budget/types/budget";
import { makeCategory } from "@/features/budget-tracker/category/test-fixtures/categoryFixtures";
import { makeExpense } from "@/features/budget-tracker/expense/test-fixtures/expenseFixtures";
import { TrackerDashboard } from "./TrackerDashboard";

const CURRENT_MONTH: IYearMonth = { year: 2026, month: 11 };

interface IBudgetSummaryState {
  budgetSummary?: IBudgetSummary;
  isBudgetSummaryLoading: boolean;
  isBudgetSummaryFetching: boolean;
  budgetSummaryError: Error | null;
  refetchBudgetSummary: () => void;
}

const setSelectedMonth = vi.fn();
const onCurrencyChange = vi.fn();
let selectedMonth: IYearMonth = CURRENT_MONTH;
let budgetState: IBudgetSummaryState;

vi.mock("@/shared/hooks/useSelectedMonth", () => ({
  useSelectedMonth: () => ({
    selectedMonth,
    currentMonth: CURRENT_MONTH,
    setSelectedMonth,
  }),
}));
vi.mock("@/features/budget-tracker/budget/hooks/useBudgetSummary", () => ({
  useBudgetSummary: () => budgetState,
}));
vi.mock("@/features/budget-tracker/category/hooks/useCategories", () => ({
  useCategories: () => ({
    categories: [makeCategory()],
    isCategoriesLoading: false,
    categoriesError: null,
    refetchCategories: vi.fn(),
  }),
}));
vi.mock(
  "@/features/budget-tracker/expense/components/AddExpenseDialog",
  () => ({
    AddExpenseDialog: ({ open }: { open: boolean }) =>
      open ? <div>add-expense-dialog</div> : null,
  }),
);
vi.mock("@/features/budget-tracker/budget/components/SetBudgetDialog", () => ({
  SetBudgetDialog: ({ open }: { open: boolean }) =>
    open ? <div>set-budget-dialog</div> : null,
}));

function makeSummary(overrides: Partial<IBudgetSummary> = {}): IBudgetSummary {
  return {
    ...CURRENT_MONTH,
    budget: 0,
    totalSpent: 0,
    remaining: 0,
    expenses: [],
    ...overrides,
  };
}

describe("TrackerDashboard", () => {
  beforeEach(() => {
    selectedMonth = CURRENT_MONTH;
    setSelectedMonth.mockReset();
    budgetState = {
      budgetSummary: undefined,
      isBudgetSummaryLoading: false,
      isBudgetSummaryFetching: false,
      budgetSummaryError: null,
      refetchBudgetSummary: vi.fn(),
    };
  });

  it("should show a loading state while the month loads", () => {
    budgetState.isBudgetSummaryLoading = true;
    render(
      <TrackerDashboard currency="USD" onCurrencyChange={onCurrencyChange} />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Loading your month…");
  });

  it("should explain a slow first load as the server waking up", () => {
    vi.useFakeTimers();
    try {
      budgetState.isBudgetSummaryLoading = true;
      render(
        <TrackerDashboard currency="USD" onCurrencyChange={onCurrencyChange} />,
      );
      // A warm API answers well before the hint appears.
      expect(screen.queryByText(/Waking up the server/)).toBeNull();

      act(() => vi.advanceTimersByTime(SLOW_LOAD_HINT_DELAY_MS));

      expect(screen.getByRole("status")).toHaveTextContent(
        "Waking up the server",
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("should mark cached data as updating while a newer copy loads", () => {
    budgetState.budgetSummary = makeSummary({ budget: 1000 });
    budgetState.isBudgetSummaryFetching = true;
    render(
      <TrackerDashboard currency="USD" onCurrencyChange={onCurrencyChange} />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Updating…");
  });

  it("should hide the updating label once the data is fresh", () => {
    budgetState.budgetSummary = makeSummary({ budget: 1000 });
    render(
      <TrackerDashboard currency="USD" onCurrencyChange={onCurrencyChange} />,
    );

    expect(screen.queryByText("Updating…")).not.toBeInTheDocument();
  });

  it("should keep saved data on screen when a refresh fails", () => {
    budgetState.budgetSummary = makeSummary({
      budget: 1000,
      totalSpent: 300,
      remaining: 700,
      expenses: [makeExpense({ id: "1", name: "Groceries", amount: 300 })],
    });
    budgetState.budgetSummaryError = new ApiError(500, "boom");
    render(
      <TrackerDashboard currency="USD" onCurrencyChange={onCurrencyChange} />,
    );

    expect(screen.getByText("Groceries")).toBeInTheDocument();
    expect(
      screen.getByText("Couldn't refresh. Showing your saved data."),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Couldn't load November 2026"),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(budgetState.refetchBudgetSummary).toHaveBeenCalled();
  });

  it("should show an error with a retry when the month fails to load", () => {
    budgetState.budgetSummaryError = new ApiError(500, "boom");
    render(
      <TrackerDashboard currency="USD" onCurrencyChange={onCurrencyChange} />,
    );

    expect(screen.getByText("Couldn't load November 2026")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(budgetState.refetchBudgetSummary).toHaveBeenCalled();
  });

  it("should show real empty states for a new month (no sample data)", () => {
    budgetState.budgetSummary = makeSummary();
    render(
      <TrackerDashboard
        firstName="Tommy"
        currency="USD"
        onCurrencyChange={onCurrencyChange}
      />,
    );

    expect(screen.getByText("Hi, Tommy")).toBeInTheDocument();
    expect(screen.getByText("No budget for November 2026")).toBeInTheDocument();
    expect(screen.getByText("No expenses yet")).toBeInTheDocument();
    expect(screen.queryByText(/Sample Item/)).not.toBeInTheDocument();
  });

  it("should render the month's data in the selected currency", () => {
    budgetState.budgetSummary = makeSummary({
      budget: 1000,
      totalSpent: 312.5,
      remaining: 687.5,
      expenses: [
        makeExpense({ id: "1", name: "Groceries", amount: 300 }),
        makeExpense({ id: "2", name: "Coffee", amount: 12.5 }),
      ],
    });
    render(
      <TrackerDashboard currency="PHP" onCurrencyChange={onCurrencyChange} />,
    );

    expect(screen.getByText("₱687.50")).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Currency: Philippine Peso. Change currency",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Groceries")).toBeInTheDocument();
    expect(
      screen.getByText("2 expenses", { selector: "[data-slot=card-action]" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Food").length).toBeGreaterThan(0);
  });

  it("should open the add-expense dialog from the header", () => {
    budgetState.budgetSummary = makeSummary();
    render(
      <TrackerDashboard currency="USD" onCurrencyChange={onCurrencyChange} />,
    );

    fireEvent.click(screen.getAllByRole("button", { name: "Add expense" })[0]);
    expect(screen.getByText("add-expense-dialog")).toBeInTheDocument();
  });

  it("should navigate between months", () => {
    budgetState.budgetSummary = makeSummary();
    render(
      <TrackerDashboard currency="USD" onCurrencyChange={onCurrencyChange} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    expect(setSelectedMonth).toHaveBeenCalledWith({ year: 2026, month: 10 });
  });

  it("should make past months read-only", () => {
    selectedMonth = { year: 2026, month: 9 };
    budgetState.budgetSummary = makeSummary({ month: 9 });
    render(
      <TrackerDashboard currency="USD" onCurrencyChange={onCurrencyChange} />,
    );

    expect(screen.getByText("Past month · view only")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^Currency: US Dollar/ }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add expense" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Set budget" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "This month" }));
    expect(setSelectedMonth).toHaveBeenCalledWith(CURRENT_MONTH);
  });
});
