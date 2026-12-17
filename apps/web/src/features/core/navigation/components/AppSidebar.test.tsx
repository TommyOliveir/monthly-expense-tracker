import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { NAV_GROUPS } from "../navItems";
import { splitNavGroups } from "../utils/featureUsage";
import { AppSidebar } from "./AppSidebar";

const pathname = vi.hoisted(() => ({ current: "/properties/0b6c" }));

vi.mock("next/navigation", () => ({
  usePathname: () => pathname.current,
}));
vi.mock("../hooks/useNavGroups", () => ({
  useNavGroups: () =>
    splitNavGroups(NAV_GROUPS, {
      guests: true,
      utilities: false,
      maintenance: false,
    }),
}));
vi.mock("../hooks/useNavBadges", () => ({
  useNavBadges: () => ({ "/payments": { count: 3, isUrgent: true } }),
}));

describe("AppSidebar", () => {
  it("should show the Rentals and Personal groups", () => {
    render(<AppSidebar />);

    expect(screen.getByText("Rentals")).toBeInTheDocument();
    expect(screen.getByText("Personal")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Expenses" })).toHaveAttribute(
      "href",
      "/tracker",
    );
  });

  it("should tuck the pages the owner doesn't use yet under More", () => {
    render(<AppSidebar />);

    expect(screen.getByRole("link", { name: "Guests" })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /Utilities/ }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "More" })).toBeInTheDocument();
  });

  it("should end with the app's tagline", () => {
    render(<AppSidebar />);

    expect(
      screen.getByText("Kwarta Mo, Condo Mo, Apartment Mo, Kontrolado Mo."),
    ).toBeInTheDocument();
  });

  it("should highlight the section of a nested page", () => {
    render(<AppSidebar />);

    expect(screen.getByRole("link", { name: "Properties" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Expenses" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("should show how many charges are due next to Payments", () => {
    render(<AppSidebar />);

    expect(screen.getByRole("link", { name: /Payments/ })).toHaveTextContent(
      "Payments3(3 due, some late)",
    );
  });
});
