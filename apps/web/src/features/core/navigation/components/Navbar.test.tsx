import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Navbar } from "./Navbar";

let pathname = "/tracker";

vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@/features/core/auth/AuthProvider", () => ({
  useAuth: () => ({ user: null, isAuthenticated: false, isLoading: false }),
}));
vi.mock("@/features/core/auth/hooks/useLogout", () => ({
  useLogout: () => ({ logout: vi.fn(), isLoggingOut: false }),
}));
vi.mock("../hooks/useNavBadges", () => ({ useNavBadges: () => ({}) }));
vi.mock("../hooks/useNavGroups", () => ({ useNavGroups: () => [] }));

describe("Navbar", () => {
  beforeEach(() => {
    pathname = "/tracker";
  });

  it("should bring a signed-out visitor back to the app page after signing in", () => {
    render(<Navbar />);

    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?mode=login&next=%2Ftracker",
    );
    expect(screen.getByRole("link", { name: "Register" })).toHaveAttribute(
      "href",
      "/login?mode=register&next=%2Ftracker",
    );
  });

  it("should bring a visitor back to a page under More after signing in", () => {
    pathname = "/maintenance";
    render(<Navbar />);

    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?mode=login&next=%2Fmaintenance",
    );
  });

  it("should open the start page after signing in from the home page", () => {
    pathname = "/";
    render(<Navbar />);

    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login?mode=login",
    );
    expect(screen.getByRole("link", { name: "Register" })).toHaveAttribute(
      "href",
      "/login?mode=register",
    );
  });
});
