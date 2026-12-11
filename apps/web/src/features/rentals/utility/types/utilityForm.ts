// Every field stays a string while typing.
export interface IMeterReadingFormValues {
  readOn: string;
  previousReading: string;
  currentReading: string;
  rate: string;
  // Empty without a lease to bill.
  dueDate: string;
}

export type MeterReadingFormErrors = Partial<
  Record<keyof IMeterReadingFormValues, string>
>;
