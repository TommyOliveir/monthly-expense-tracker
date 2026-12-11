import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { makeTenant } from "../test-fixtures/tenantFixtures";
import { TenantProfileHeader } from "./TenantProfileHeader";

describe("TenantProfileHeader", () => {
  it("should show a tenant's label and contact details", () => {
    render(
      <TenantProfileHeader
        tenant={makeTenant()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText("tenant")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Maria Dela Cruz" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "0917 123 4567" })).toHaveAttribute(
      "href",
      "tel:0917 123 4567",
    );
    expect(
      screen.getByRole("link", { name: "maria@example.com" }),
    ).toHaveAttribute("href", "mailto:maria@example.com");
    expect(screen.getByText("Passport ···567A")).toBeInTheDocument();
    expect(screen.getByRole("banner")).toHaveClass("bg-brand/8");
  });

  it("should color a guest's header violet", () => {
    render(
      <TenantProfileHeader
        tenant={makeTenant({ type: "GUEST", fullName: "Jose", email: null })}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText("guest")).toBeInTheDocument();
    expect(screen.getByRole("banner")).toHaveClass("bg-stay/8");
    expect(screen.queryByRole("link", { name: /@/ })).not.toBeInTheDocument();
  });
});
