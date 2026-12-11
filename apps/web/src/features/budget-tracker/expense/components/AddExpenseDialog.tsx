"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { formatCurrency, formatMonthLabel } from "@/shared/lib/format";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import {
  getDefaultExpenseDate,
  getFirstDateOfMonth,
  getLastDateOfMonth,
  type IYearMonth,
} from "@/shared/lib/yearMonth";
import { useOnlineStatus } from "@/features/core/pwa/hooks/useOnlineStatus";
import { ManageCategoriesDialog } from "@/features/budget-tracker/category/components/ManageCategoriesDialog";
import type { ICategory } from "@/features/budget-tracker/category/types/category";
import type { CurrencyCode } from "@/features/budget-tracker/currency/currencies";
import { useCoinSound } from "../hooks/useCoinSound";
import { ExpenseForm } from "./ExpenseForm";
import { useCreateExpense } from "../hooks/useCreateExpense";
import { useExpenseFormState } from "../hooks/useExpenseFormState";

interface IAddExpenseDialogProps {
  open: boolean;
  onClose: () => void;
  period: IYearMonth;
  currency: CurrencyCode;
  onCurrencyChange: (currency: CurrencyCode) => void;
  categories: ICategory[];
  isCategoriesLoading: boolean;
  categoriesError: string | null;
  onRetryCategories: () => void;
}

interface IAddExpenseFormContainerProps extends Omit<
  IAddExpenseDialogProps,
  "open" | "onClose"
> {
  onClose: () => void;
}

export const AddExpenseDialog = ({
  open,
  onClose,
  ...formProps
}: IAddExpenseDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">
            Add expense
          </DialogTitle>
          <DialogDescription>
            Record a purchase for {formatMonthLabel(formProps.period)}.
          </DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so the form starts fresh each time. */}
        <AddExpenseFormContainer {...formProps} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
};

const AddExpenseFormContainer = ({
  period,
  currency,
  onCurrencyChange,
  categories,
  isCategoriesLoading,
  categoriesError,
  onRetryCategories,
  onClose,
}: IAddExpenseFormContainerProps) => {
  const { createExpense, isCreatingExpense } = useCreateExpense();
  const isOnline = useOnlineStatus();
  const { playCoin } = useCoinSound();

  const {
    formValues,
    errors,
    submitError,
    setSubmitError,
    handleChange,
    validate,
  } = useExpenseFormState({
    initialValues: () => ({
      name: "",
      amount: "",
      categoryId: "",
      date: getDefaultExpenseDate(period),
    }),
    categories,
    period,
    // Pre-select the first category so the common case needs no extra click.
    fallbackToFirstCategory: true,
  });
  const [isManagingCategories, setIsManagingCategories] = useState(false);

  const handleSubmit = () => {
    const payload = validate();
    if (!payload) return;

    // Don't queue the save: an offline save would wait in memory and be lost
    // if the app closes. The user keeps their input and saves once online.
    if (!isOnline) return;

    setSubmitError(null);
    createExpense(payload, {
      onSuccess: () => {
        playCoin();
        toast.success("Expense added", {
          description: `${payload.name} · ${formatCurrency(payload.amount, currency)}`,
        });
        onClose();
      },
      onError: (error) => setSubmitError(getErrorMessage(error)),
    });
  };

  return (
    <>
      <ExpenseForm
        values={formValues}
        errors={errors}
        categories={categories}
        isCategoriesLoading={isCategoriesLoading}
        categoriesError={categoriesError}
        currency={currency}
        dateRange={{
          min: getFirstDateOfMonth(period),
          max: getLastDateOfMonth(period),
        }}
        isSubmitting={isCreatingExpense}
        isOffline={!isOnline}
        submitError={submitError}
        onChange={handleChange}
        onCurrencyChange={onCurrencyChange}
        onSubmit={handleSubmit}
        onCancel={onClose}
        onManageCategories={() => setIsManagingCategories(true)}
        onRetryCategories={onRetryCategories}
      />
      <ManageCategoriesDialog
        open={isManagingCategories}
        onClose={() => setIsManagingCategories(false)}
        categories={categories}
        onCategoryCreated={(category) =>
          handleChange("categoryId", category.id)
        }
      />
    </>
  );
};
