import { parseAmount } from "@/shared/lib/money";
import {
  addDays,
  countNights,
  getManilaToday,
  isCalendarDate,
  toDateInput,
} from "@/shared/lib/calendarDate";
import { parseWholeNumber } from "@/features/rentals/shared/lib/parseNumber";
import type { IStayWithUnit, IUpdateStayPayload } from "../types/booking";
import type { IStayFormValues, StayFormErrors } from "../types/bookingForm";
import { parseAmountOrDefault } from "./parseAmountOrDefault";

const MAX_NOTES_LENGTH = 1000;

type StayFormValidation =
  | { ok: true; unitId: string; payload: IUpdateStayPayload }
  | { ok: false; errors: StayFormErrors };

export function getStayFormValues(stay?: IStayWithUnit): IStayFormValues {
  const today = getManilaToday();
  return {
    unitId: stay?.unitId ?? "",
    checkIn: stay ? toDateInput(stay.checkIn) : today,
    checkOut: stay ? toDateInput(stay.checkOut) : addDays(today, 1),
    nightlyRate: stay ? String(stay.nightlyRate) : "",
    guests: stay ? String(stay.guests) : "1",
    cleaningFee: stay?.cleaningFee ? String(stay.cleaningFee) : "",
    source: stay?.source ?? "DIRECT",
    notes: stay?.notes ?? "",
  };
}

/** Nights and the total (nights × rate + cleaning), once both are valid. */
export function getStayTotal(values: IStayFormValues) {
  if (!isCalendarDate(values.checkIn) || !isCalendarDate(values.checkOut)) {
    return null;
  }
  const nights = countNights(values.checkIn, values.checkOut);
  const rate = parseAmount(values.nightlyRate);
  const cleaningFee = parseAmountOrDefault(values.cleaningFee, 0);
  if (nights < 1 || !rate.ok || !cleaningFee.ok) return null;
  return {
    nights,
    total: Math.round((nights * rate.value + cleaningFee.value) * 100) / 100,
  };
}

export function validateStayForm(values: IStayFormValues): StayFormValidation {
  const errors: StayFormErrors = {};

  if (!values.unitId) errors.unitId = "Choose the unit.";
  if (!isCalendarDate(values.checkIn)) errors.checkIn = "Enter a valid date.";
  if (!isCalendarDate(values.checkOut)) {
    errors.checkOut = "Enter a valid date.";
  } else if (values.checkOut <= values.checkIn) {
    errors.checkOut = "Check-out must be after check-in.";
  }

  const nightlyRate = parseAmount(values.nightlyRate);
  const guests = parseWholeNumber(values.guests, 1, 50);
  const cleaningFee = parseAmountOrDefault(values.cleaningFee, 0);
  const notes = values.notes.trim();

  if (!nightlyRate.ok) errors.nightlyRate = nightlyRate.error;
  if (!guests.ok) errors.guests = guests.error;
  if (!cleaningFee.ok) errors.cleaningFee = cleaningFee.error;
  if (notes.length > MAX_NOTES_LENGTH) {
    errors.notes = `Keep notes under ${MAX_NOTES_LENGTH} characters.`;
  }

  if (
    !nightlyRate.ok ||
    !guests.ok ||
    !cleaningFee.ok ||
    Object.keys(errors).length > 0
  ) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    unitId: values.unitId,
    payload: {
      checkIn: values.checkIn,
      checkOut: values.checkOut,
      nightlyRate: nightlyRate.value,
      guests: guests.value,
      cleaningFee: cleaningFee.value,
      source: values.source,
      notes: notes || null,
    },
  };
}
