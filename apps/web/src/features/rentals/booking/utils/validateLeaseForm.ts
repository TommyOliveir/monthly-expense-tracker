import { parseAmount } from "@/shared/lib/money";
import {
  getManilaToday,
  isCalendarDate,
  toDateInput,
} from "@/shared/lib/calendarDate";
import { parseWholeNumber } from "@/features/rentals/shared/lib/parseNumber";
import type { ILeaseWithUnit, IUpdateLeasePayload } from "../types/booking";
import type { ILeaseFormValues, LeaseFormErrors } from "../types/bookingForm";
import { parseAmountOrDefault } from "./parseAmountOrDefault";

const MAX_NOTES_LENGTH = 1000;

type LeaseFormValidation =
  | { ok: true; unitId: string; payload: IUpdateLeasePayload }
  | { ok: false; errors: LeaseFormErrors };

export function getLeaseFormValues(lease?: ILeaseWithUnit): ILeaseFormValues {
  return {
    unitId: lease?.unitId ?? "",
    startDate: lease ? toDateInput(lease.startDate) : getManilaToday(),
    endDate: lease?.endDate ? toDateInput(lease.endDate) : "",
    monthlyRent: lease ? String(lease.monthlyRent) : "",
    dueDay: lease ? String(lease.dueDay) : "5",
    advanceMonths: lease ? String(lease.advanceMonths) : "1",
    depositMonths: lease ? String(lease.depositMonths) : "2",
    depositAmount: lease ? String(lease.depositAmount) : "",
    notes: lease?.notes ?? "",
  };
}

/** The deposit to suggest: months × rent, when both are valid. */
export function getSuggestedDeposit(values: ILeaseFormValues) {
  const rent = parseAmount(values.monthlyRent);
  const months = parseWholeNumber(values.depositMonths, 0, 12);
  if (!rent.ok || !months.ok) return null;
  return Math.round(rent.value * months.value * 100) / 100;
}

export function validateLeaseForm(
  values: ILeaseFormValues,
): LeaseFormValidation {
  const errors: LeaseFormErrors = {};

  if (!values.unitId) errors.unitId = "Choose the unit.";
  if (!isCalendarDate(values.startDate)) {
    errors.startDate = "Enter the first day of the lease.";
  }
  if (values.endDate) {
    if (!isCalendarDate(values.endDate)) {
      errors.endDate = "Enter a valid date.";
    } else if (values.endDate < values.startDate) {
      errors.endDate = "The end date can't be before the start.";
    }
  }

  const monthlyRent = parseAmount(values.monthlyRent);
  const dueDay = parseWholeNumber(values.dueDay, 1, 28);
  const advanceMonths = parseWholeNumber(values.advanceMonths, 0, 12);
  const depositMonths = parseWholeNumber(values.depositMonths, 0, 12);
  const depositAmount = parseAmountOrDefault(
    values.depositAmount,
    getSuggestedDeposit(values) ?? 0,
  );
  const notes = values.notes.trim();

  if (!monthlyRent.ok) errors.monthlyRent = monthlyRent.error;
  if (!dueDay.ok) errors.dueDay = dueDay.error;
  if (!advanceMonths.ok) errors.advanceMonths = advanceMonths.error;
  if (!depositMonths.ok) errors.depositMonths = depositMonths.error;
  if (!depositAmount.ok) errors.depositAmount = depositAmount.error;
  if (notes.length > MAX_NOTES_LENGTH) {
    errors.notes = `Keep notes under ${MAX_NOTES_LENGTH} characters.`;
  }

  if (
    !monthlyRent.ok ||
    !dueDay.ok ||
    !advanceMonths.ok ||
    !depositMonths.ok ||
    !depositAmount.ok ||
    Object.keys(errors).length > 0
  ) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    unitId: values.unitId,
    payload: {
      startDate: values.startDate,
      endDate: values.endDate || null,
      monthlyRent: monthlyRent.value,
      dueDay: dueDay.value,
      advanceMonths: advanceMonths.value,
      depositMonths: depositMonths.value,
      depositAmount: depositAmount.value,
      notes: notes || null,
    },
  };
}
