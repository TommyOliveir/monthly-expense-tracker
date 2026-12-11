import {
  getManilaToday,
  isCalendarDate,
  toDateInput,
} from "@/shared/lib/calendarDate";
import { formatManilaDate } from "@/shared/lib/format";
import { parseAmount } from "@/shared/lib/money";
import { getFirstDateOfMonth, type IYearMonth } from "@/shared/lib/yearMonth";
import type { IInternetBillPayload, IInternetRow } from "../types/utility";
import type {
  IInternetBillFormValues,
  InternetBillFormErrors,
} from "../types/utilityForm";
import { getNextRentDate } from "./meterReadingForm";
import { getSuggestedEntryDay } from "./utilityLease";

type InternetBillValidation =
  | {
      ok: true;
      payload: Omit<IInternetBillPayload, "unitId" | "year" | "month">;
    }
  | { ok: false; errors: InternetBillFormErrors };

/** The saved bill, or last month's amount to start from. */
export function getInternetBillFormValues(
  row: IInternetRow,
  suggestedBilledOn: string,
): IInternetBillFormValues {
  const { entry, lease, bill } = row;
  const billedOn = entry
    ? toDateInput(entry.billedOn)
    : getSuggestedEntryDay(lease, suggestedBilledOn);
  let dueDate = "";
  if (bill) {
    dueDate = toDateInput(bill.dueDate);
  } else if (lease) {
    dueDate = getNextRentDate(billedOn, lease.dueDay);
  }
  const amount = entry?.amount ?? row.suggestedAmount;
  return {
    billedOn,
    amount: amount === null ? "" : String(amount),
    dueDate,
  };
}

export function validateInternetBillForm(
  values: IInternetBillFormValues,
  month: IYearMonth,
  today: string = getManilaToday(),
): InternetBillValidation {
  const errors: InternetBillFormErrors = {};

  if (!isCalendarDate(values.billedOn)) {
    errors.billedOn = "Enter the day you bill it.";
  } else if (values.billedOn < getFirstDateOfMonth(month)) {
    errors.billedOn = "Bill it on or after the 1st of this month.";
  } else if (values.billedOn > today) {
    errors.billedOn = "The bill date can't be in the future.";
  }

  const amount = parseAmount(values.amount);
  if (!amount.ok) errors.amount = amount.error;

  if (values.dueDate) {
    if (!isCalendarDate(values.dueDate)) {
      errors.dueDate = "Enter a valid date.";
    } else if (values.dueDate < values.billedOn) {
      errors.dueDate = "It can't be due before the day you bill it.";
    }
  }

  if (!amount.ok || Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    payload: {
      billedOn: values.billedOn,
      amount: amount.value,
      ...(values.dueDate && { dueDate: values.dueDate }),
    },
  };
}

/** Why a saved bill has no charge, or null when it has one. */
export function describeInternetUnbilled(row: IInternetRow) {
  if (!row.entry || row.bill) return null;
  if (!row.lease) {
    return `Not billed: no lease on ${formatManilaDate(row.entry.billedOn)}.`;
  }
  return "Nothing to bill for this month.";
}
