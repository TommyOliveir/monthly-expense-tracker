import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BookingKindBadge } from "./BookingKindBadge";

describe("BookingKindBadge", () => {
  it("should tell a monthly lease from a short stay", () => {
    render(
      <>
        <BookingKindBadge kind="LEASE" />
        <BookingKindBadge kind="STAY" />
      </>,
    );

    expect(screen.getByText("Monthly lease")).toHaveClass(
      "text-brand-foreground",
    );
    expect(screen.getByText("Short stay")).toHaveClass("text-stay");
  });
});
