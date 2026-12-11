import {
  getManilaToday,
  isCalendarDate,
  toDateInput,
} from "@/shared/lib/calendarDate";
import { getFirstDateOfMonth, type IYearMonth } from "@/shared/lib/yearMonth";
import type { IMeterReadingPayload, IMeterRow } from "../types/utility";
import type {
  IMeterReadingFormValues,
  MeterReadingFormErrors,
} from "../types/utilityForm";
import { getSuggestedEntryDay } from "./utilityLease";

// Decimal(10, 2) readings and Decimal(10, 4) rates in the database.
const MAX_READING = 99_999_999.99;
const MAX_RATE = 999_999.9999;
const NUMBER_PATTERN = /^\d+(\.\d+)?$/;

type ParsedMeterNumber =
  { ok: true; value: number } | { ok: false; error: string };

type MeterReadingValidation =
  | {
      ok: true;
      payload: Omit<
        IMeterReadingPayload,
        "unitId" | "utility" | "year" | "month"
      >;
    }
  | { ok: false; errors: MeterReadingFormErrors };

function toInput(value: number | null | undefined) {
  return value === null || value === undefined ? "" : String(value);
}

/** A meter number or rate; unlike money, zero is allowed (a new meter). */
function parseMeterNumber(
  input: string,
  maxDecimals: number,
  max: number,
): ParsedMeterNumber {
  const trimmed = input.trim().replace(/,/g, "");
  if (!trimmed) return { ok: false, error: "Enter a number." };
  if (!NUMBER_PATTERN.test(trimmed)) {
    return { ok: false, error: "Enter a number, like 1234.5." };
  }
  const [, decimals = ""] = trimmed.split(".");
  if (decimals.length > maxDecimals) {
    return { ok: false, error: `Use at most ${maxDecimals} decimal places.` };
  }
  const value = Number(trimmed);
  if (value > max) return { ok: false, error: "That number is too large." };
  return { ok: true, value };
}

/**
 * The lease's next rent day on or after the reading ("YYYY-MM-DD"), when the
 * API makes the bill due unless the owner picks another day.
 */
export function getNextRentDate(readOn: string, dueDay: number) {
  const [year, month, day] = readOn.split("-").map(Number);
  const pad = (value: number) => String(value).padStart(2, "0");
  if (day <= dueDay) return `${year}-${pad(month)}-${pad(dueDay)}`;
  return month === 12
    ? `${year + 1}-01-${pad(dueDay)}`
    : `${year}-${pad(month + 1)}-${pad(dueDay)}`;
}

/** The saved reading, or last month's reading and rate to start from. */
export function getMeterReadingFormValues(
  row: IMeterRow,
  suggestedReadOn: string,
): IMeterReadingFormValues {
  const { reading, lease, bill } = row;
  const readOn = reading
    ? toDateInput(reading.readOn)
    : getSuggestedEntryDay(lease, suggestedReadOn);
  let dueDate = "";
  if (bill) {
    dueDate = toDateInput(bill.dueDate);
  } else if (lease) {
    dueDate = getNextRentDate(readOn, lease.dueDay);
  }
  return {
    readOn,
    previousReading: toInput(reading?.previousReading ?? row.suggestedPrevious),
    currentReading: toInput(reading?.currentReading),
    rate: toInput(reading?.rate ?? row.suggestedRate),
    dueDate,
  };
}

/** Usage × rate as the owner types, or null until both are valid. */
export function previewMeterBill(values: IMeterReadingFormValues) {
  const previous = parseMeterNumber(values.previousReading, 2, MAX_READING);
  const current = parseMeterNumber(values.currentReading, 2, MAX_READING);
  const rate = parseMeterNumber(values.rate, 4, MAX_RATE);
  if (!previous.ok || !current.ok || !rate.ok) return null;
  if (current.value < previous.value) return null;
  // In whole centavos and ten-thousandths of a peso, so the amount rounds
  // half up exactly like the API's Decimal maths.
  const usageCentiUnits =
    BigInt(Math.round(current.value * 100)) -
    BigInt(Math.round(previous.value * 100));
  const rateTenThousandths = BigInt(Math.round(rate.value * 10_000));
  const amountCentavos =
    (usageCentiUnits * rateTenThousandths + BigInt(5_000)) / BigInt(10_000);
  return {
    usage: Number(usageCentiUnits) / 100,
    rate: rate.value,
    amount: Number(amountCentavos) / 100,
  };
}

export function validateMeterReadingForm(
  values: IMeterReadingFormValues,
  month: IYearMonth,
  today: string = getManilaToday(),
): MeterReadingValidation {
  const errors: MeterReadingFormErrors = {};

  if (!isCalendarDate(values.readOn)) {
    errors.readOn = "Enter the day you read the meter.";
  } else if (values.readOn < getFirstDateOfMonth(month)) {
    errors.readOn = "Read it on or after the 1st of this month.";
  } else if (values.readOn > today) {
    errors.readOn = "The reading can't be in the future.";
  }

  const previous = parseMeterNumber(values.previousReading, 2, MAX_READING);
  const current = parseMeterNumber(values.currentReading, 2, MAX_READING);
  const rate = parseMeterNumber(values.rate, 4, MAX_RATE);
  if (!previous.ok) errors.previousReading = previous.error;
  if (!current.ok) errors.currentReading = current.error;
  if (!rate.ok) errors.rate = rate.error;
  if (previous.ok && current.ok && current.value < previous.value) {
    errors.currentReading = "It can't be lower than the previous reading.";
  }
  if (values.dueDate) {
    if (!isCalendarDate(values.dueDate)) {
      errors.dueDate = "Enter a valid date.";
    } else if (values.dueDate < values.readOn) {
      errors.dueDate = "It can't be due before the meter was read.";
    }
  }

  if (!previous.ok || !current.ok || !rate.ok || Object.keys(errors).length) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    payload: {
      readOn: values.readOn,
      previousReading: previous.value,
      currentReading: current.value,
      rate: rate.value,
      ...(values.dueDate && { dueDate: values.dueDate }),
    },
  };
}
