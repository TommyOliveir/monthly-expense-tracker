import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { NAV_GROUPS } from "../navItems";
import { MobileNavMenu } from "./MobileNavMenu";

interface IRenderOptions {
  onLogout?: () => void;
  isLoggingOut?: boolean;
}

function renderMenu({
  onLogout = vi.fn(),
  isLoggingOut = false,
}: IRenderOptions = {}) {
  render(
    <MobileNavMenu
      groups={NAV_GROUPS}
      pathname="/properties/0b6c"
      displayName="Juan Dela Cruz"
      email="juan@example.com"
      onLogout={onLogout}
      isLoggingOut={isLoggingOut}
    />,
  );
}

async function openMenu() {
  fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
  return screen.findByRole("dialog");
}

describe("MobileNavMenu", () => {
  it("should open a drawer with the user and grouped navigation links", async () => {
    renderMenu();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const dialog = await openMenu();

    expect(dialog).toHaveTextContent("Juan Dela Cruz");
    expect(dialog).toHaveTextContent("juan@example.com");
    expect(dialog).toHaveTextContent("Rentals");
    expect(dialog).toHaveTextContent("Personal");
    expect(screen.getByRole("link", { name: "Expenses" })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "About KwartaKo" }),
    ).toBeInTheDocument();
  });

  it("should mark the section of the current route as active", async () => {
    renderMenu();
    await openMenu();

    expect(screen.getByRole("link", { name: "Properties" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Expenses" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("should close the drawer when a link is chosen", async () => {
    renderMenu();
    await openMenu();

    fireEvent.click(screen.getByRole("link", { name: "Expenses" }));

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("should call onLogout from the drawer", async () => {
    const onLogout = vi.fn();
    renderMenu({ onLogout });
    await openMenu();

    fireEvent.click(screen.getByRole("button", { name: "Log out" }));

    expect(onLogout).toHaveBeenCalledOnce();
  });

  it("should disable log out while logging out", async () => {
    renderMenu({ isLoggingOut: true });
    await openMenu();

    expect(screen.getByRole("button", { name: "Logging out…" })).toBeDisabled();
  });
});
