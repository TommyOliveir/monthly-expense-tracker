import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeCharge } from "../test-fixtures/paymentFixtures";
import { describeCharge, describePayment } from "./paymentLabels";
import { filterCharges, summarizeCharges } from "./summarizeCharges";
import { getChargeFormValues, validateChargeForm } from "./validateChargeForm";
import {
  getPaymentFormValues,
  validatePaymentForm,
} from "./validatePaymentForm";

describe("describeCharge", () => {
  it("should name rent by the month it pays for", () => {
    expect(describeCharge(makeCharge())).toBe("Rent · March 2027");
  });

  it("should show a stay's dates and a bill's description", () => {
    const stay = makeCharge({
      kind: "STAY",
      periodYear: 2027,
      periodMonth: 2,
      booking: {
        ...makeCharge().booking,
        kind: "STAY",
        from: "2027-02-12T00:00:00.000Z",
        to: "2027-02-15T00:00:00.000Z",
      },
    });
    const bill = makeCharge({ kind: "OTHER", description: "Water, March" });

    expect(describeCharge(stay)).toBe("Stay · Feb 12, 2027 – Feb 15, 2027");
    expect(describeCharge(bill)).toBe("Water, March");
  });
});

describe("describePayment", () => {
  it("should add the reference number when there is one", () => {
    expect(describePayment({ method: "GCASH", reference: "123" })).toBe(
      "GCash · ref 123",
    );
    expect(describePayment({ method: "CASH", reference: null })).toBe("Cash");
  });
});

describe("summarizeCharges", () => {
  it("should add amounts to the centavo", () => {
    const summary = summarizeCharges([
      makeCharge({ amountDue: 0.1, amountPaid: 0.1, balance: 0 }),
      makeCharge({ amountDue: 0.2, amountPaid: 0, balance: 0.2 }),
    ]);

    expect(summary).toEqual({
      expected: 0.3,
      collected: 0.1,
      outstanding: 0.2,
      overdueCount: 0,
    });
  });
});

describe("filterCharges", () => {
  const charges = [
    makeCharge({ id: "paid", status: "PAID" }),
    makeCharge({ id: "partial", status: "PARTIAL" }),
    makeCharge({ id: "overdue", status: "OVERDUE" }),
  ];

  it("should count partly paid and overdue charges as not paid", () => {
    expect(filterCharges(charges, "UNPAID").map(({ id }) => id)).toEqual([
      "partial",
      "overdue",
    ]);
  });
});

describe("validatePaymentForm", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2027-03-10T02:00:00Z") });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should start with the whole balance paid today", () => {
    expect(getPaymentFormValues({ balance: 13000 })).toMatchObject({
      amount: "13000",
      paidOn: "2027-03-10",
    });
  });

  it("should refuse more than the balance and a future date", () => {
    const result = validatePaymentForm(
      {
        ...getPaymentFormValues({ balance: 13000 }),
        amount: "13,000.01",
        paidOn: "2027-03-11",
      },
      13000,
    );

    expect(result).toEqual({
      ok: false,
      errors: {
        amount: "That's more than the ₱13,000.00 balance.",
        paidOn: "The payment date can't be in the future.",
      },
    });
  });

  it("should send a blank reference as null", () => {
    const result = validatePaymentForm(
      { ...getPaymentFormValues({ balance: 13000 }), reference: "  " },
      13000,
    );

    expect(result).toEqual({
      ok: true,
      payload: {
        amount: 13000,
        paidOn: "2027-03-10",
        method: "CASH",
        reference: null,
        notes: null,
      },
    });
  });
});

describe("validateChargeForm", () => {
  it("should require what the charge is for", () => {
    const result = validateChargeForm({
      ...getChargeFormValues(),
      amount: "1850.50",
    });

    expect(result).toEqual({
      ok: false,
      errors: {
        description: "Say what it's for, like Electricity for March.",
      },
    });
  });
});
