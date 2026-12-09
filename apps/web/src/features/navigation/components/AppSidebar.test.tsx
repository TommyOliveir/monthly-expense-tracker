import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppSidebar } from "./AppSidebar";

const pathname = vi.hoisted(() => ({ current: "/properties/0b6c" }));

vi.mock("next/navigation", () => ({
  usePathname: () => pathname.current,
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
});
