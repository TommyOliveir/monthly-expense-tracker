import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppAuthGate } from "./AppAuthGate";

let authState = { isAuthenticated: false, isLoading: false };

vi.mock("next/navigation", () => ({ usePathname: () => "/tracker" }));
vi.mock("../AuthProvider", () => ({ useAuth: () => authState }));

describe("AppAuthGate", () => {
  beforeEach(() => {
    authState = { isAuthenticated: false, isLoading: false };
  });

  it("should link to sign-in with the current page to return to", () => {
    render(<AppAuthGate>Expenses</AppAuthGate>);

    expect(screen.getByRole("link", { name: /sign in/i })).toHaveAttribute(
      "href",
      "/login?mode=login&next=%2Ftracker",
    );
    expect(screen.queryByText("Expenses")).not.toBeInTheDocument();
  });

  it("should show the page once the user is signed in", () => {
    authState = { isAuthenticated: true, isLoading: false };
    render(<AppAuthGate>Expenses</AppAuthGate>);

    expect(screen.getByText("Expenses")).toBeInTheDocument();
  });
});
