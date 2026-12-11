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

// Every field stays a string while typing.
export interface IInternetBillFormValues {
  billedOn: string;
  amount: string;
  // Empty without a lease to charge.
  dueDate: string;
}

export type InternetBillFormErrors = Partial<
  Record<keyof IInternetBillFormValues, string>
>;
