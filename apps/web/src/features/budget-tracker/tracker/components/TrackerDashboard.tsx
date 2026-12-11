"use client";

import { useState } from "react";
import { PlusIcon } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  formatCurrency,
  formatMonthLabel,
  formatPercent,
} from "@/shared/lib/format";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import {
  compareYearMonth,
  shiftYearMonth,
  toLocalDateInputValue,
} from "@/shared/lib/yearMonth";
import { RetryAlert } from "@/shared/components/RetryAlert";
import { StatCard } from "@/shared/components/StatCard";
import { useSelectedMonth } from "@/shared/hooks/useSelectedMonth";
import { BudgetOverviewCard } from "@/features/budget-tracker/budget/components/BudgetOverviewCard";
import { SetBudgetDialog } from "@/features/budget-tracker/budget/components/SetBudgetDialog";
import { useBudgetSummary } from "@/features/budget-tracker/budget/hooks/useBudgetSummary";
import { getBudgetStatus } from "@/features/budget-tracker/budget/utils/getBudgetStatus";
import { CategoryBreakdown } from "@/features/budget-tracker/category/components/CategoryBreakdown";
import { useCategories } from "@/features/budget-tracker/category/hooks/useCategories";
import { buildCategoryBreakdown } from "@/features/budget-tracker/category/utils/buildCategoryBreakdown";
import type { CurrencyCode } from "@/features/budget-tracker/currency/currencies";
import { AddExpenseDialog } from "@/features/budget-tracker/expense/components/AddExpenseDialog";
import { EditExpenseDialog } from "@/features/budget-tracker/expense/components/EditExpenseDialog";
import { ExpenseList } from "@/features/budget-tracker/expense/components/ExpenseList";
import type { IExpenseWithCategory } from "@/features/budget-tracker/expense/types/expense";
import { groupExpensesByDay } from "@/features/budget-tracker/expense/utils/groupExpensesByDay";
import { AddExpenseBar } from "./AddExpenseBar";
import { TrackerHeader } from "./TrackerHeader";
import { TrackerContentLoading } from "./TrackerContentLoading";

interface ITrackerDashboardProps {
  firstName?: string;
  currency: CurrencyCode;
  onCurrencyChange: (currency: CurrencyCode) => void;
}

export const TrackerDashboard = ({
  firstName,
  currency,
  onCurrencyChange,
}: ITrackerDashboardProps) => {
  const { selectedMonth, currentMonth, setSelectedMonth } = useSelectedMonth();
  const {
    budgetSummary,
    isBudgetSummaryLoading,
    isBudgetSummaryFetching,
    budgetSummaryError,
    refetchBudgetSummary,
  } = useBudgetSummary(selectedMonth);
  const {
    categories,
    isCategoriesLoading,
    categoriesError,
    refetchCategories,
  } = useCategories();

  const [isExpenseDialogOpen, setIsExpenseDialogOpen] = useState(false);
  const [isBudgetDialogOpen, setIsBudgetDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] =
    useState<IExpenseWithCategory | null>(null);

  const monthComparison = compareYearMonth(selectedMonth, currentMonth);
  const isReadOnly = monthComparison < 0;
  const monthLabel = formatMonthLabel(selectedMonth);

  const expenses = budgetSummary?.expenses ?? [];
  const breakdown = buildCategoryBreakdown(expenses);
  const dayGroups = groupExpensesByDay(
    expenses,
    toLocalDateInputValue(new Date()),
  );

  const budget = budgetSummary?.budget ?? 0;
  const totalSpent = budgetSummary?.totalSpent ?? 0;
  const remaining = budgetSummary?.remaining ?? budget - totalSpent;
  const topCategory = breakdown[0];

  const hasSummary = budgetSummary !== undefined;

  const openExpenseDialog = () => setIsExpenseDialogOpen(true);

  const renderContent = () => {
    if (isBudgetSummaryLoading) return <TrackerContentLoading />;

    // Nothing to show at all: the error takes the whole content area.
    if (budgetSummaryError && !hasSummary) {
      return (
        <RetryAlert
          variant="destructive"
          title={`Couldn't load ${monthLabel}`}
          description={getErrorMessage(budgetSummaryError)}
          onRetry={() => refetchBudgetSummary()}
        />
      );
    }

    return (
      <>
        {/* A failed refresh must not hide the saved data already on screen. */}
        {budgetSummaryError && (
          <RetryAlert
            variant="default"
            title="Couldn't refresh. Showing your saved data."
            description={getErrorMessage(budgetSummaryError)}
            onRetry={() => refetchBudgetSummary()}
          />
        )}
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-12">
          <BudgetOverviewCard
            className="lg:col-span-8"
            budget={budget}
            totalSpent={totalSpent}
            remaining={remaining}
            status={getBudgetStatus(budget, totalSpent)}
            currency={currency}
            monthLabel={monthLabel}
            isReadOnly={isReadOnly}
            onEditBudget={() => setIsBudgetDialogOpen(true)}
          />

          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:col-span-4 lg:grid-cols-1">
            <StatCard
              label="Spent"
              value={formatCurrency(totalSpent, currency)}
              hint={`${expenses.length} ${expenses.length === 1 ? "expense" : "expenses"}`}
            />
            <StatCard
              label="Top category"
              value={topCategory?.name ?? "—"}
              hint={
                topCategory
                  ? `${formatPercent(topCategory.share)} of spending`
                  : "No spending yet"
              }
            />
          </div>

          <CategoryBreakdown
            className="self-start lg:sticky lg:top-24 lg:col-span-4 lg:col-start-9 lg:row-start-2"
            items={breakdown}
            currency={currency}
          />

          <ExpenseList
            className="lg:col-span-8 lg:col-start-1 lg:row-start-2"
            groups={dayGroups}
            expenseCount={expenses.length}
            currency={currency}
            emptyDescription={
              isReadOnly
                ? `Nothing was recorded in ${monthLabel}.`
                : "Add your first expense to start tracking this month."
            }
            // Past months are a fixed record, like adding: no edit or delete.
            onSelectExpense={isReadOnly ? undefined : setEditingExpense}
            emptyAction={
              isReadOnly ? undefined : (
                <Button className="h-10 px-4" onClick={openExpenseDialog}>
                  <PlusIcon aria-hidden />
                  Add expense
                </Button>
              )
            }
          />
        </div>
      </>
    );
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pt-6 pb-28 sm:px-6 sm:pt-8 sm:pb-12 lg:px-8">
      <TrackerHeader
        firstName={firstName}
        monthLabel={monthLabel}
        isCurrentMonth={monthComparison === 0}
        isReadOnly={isReadOnly}
        // Data is on screen (e.g. restored from the cache) but a newer copy
        // is still loading, which can take a while when the API is waking up.
        isSyncing={isBudgetSummaryFetching && hasSummary}
        currency={currency}
        onCurrencyChange={onCurrencyChange}
        onPreviousMonth={() =>
          setSelectedMonth(shiftYearMonth(selectedMonth, -1))
        }
        onNextMonth={() => setSelectedMonth(shiftYearMonth(selectedMonth, 1))}
        onCurrentMonth={() => setSelectedMonth(currentMonth)}
        onAddExpense={openExpenseDialog}
      />

      {renderContent()}

      {!isReadOnly && (
        <>
          <AddExpenseBar onAddExpense={openExpenseDialog} />
          <AddExpenseDialog
            open={isExpenseDialogOpen}
            onClose={() => setIsExpenseDialogOpen(false)}
            period={selectedMonth}
            currency={currency}
            onCurrencyChange={onCurrencyChange}
            categories={categories}
            isCategoriesLoading={isCategoriesLoading}
            categoriesError={
              categoriesError ? getErrorMessage(categoriesError) : null
            }
            onRetryCategories={() => refetchCategories()}
          />
          <EditExpenseDialog
            expense={editingExpense}
            onClose={() => setEditingExpense(null)}
            period={selectedMonth}
            currency={currency}
            onCurrencyChange={onCurrencyChange}
            categories={categories}
            isCategoriesLoading={isCategoriesLoading}
            categoriesError={
              categoriesError ? getErrorMessage(categoriesError) : null
            }
            onRetryCategories={() => refetchCategories()}
          />
          <SetBudgetDialog
            open={isBudgetDialogOpen}
            onClose={() => setIsBudgetDialogOpen(false)}
            period={selectedMonth}
            currentBudget={budget}
            totalSpent={totalSpent}
            currency={currency}
          />
        </>
      )}
    </main>
  );
};
