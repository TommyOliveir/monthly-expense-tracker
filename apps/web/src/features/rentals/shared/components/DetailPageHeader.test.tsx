import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DetailChip } from "./DetailChip";
import { DetailPageHeader } from "./DetailPageHeader";

describe("DetailPageHeader", () => {
  it("should show the title, badge and details in a tinted panel", () => {
    render(
      <DetailPageHeader
        panelClass="bg-condo/8"
        badge={<span>Condo</span>}
        title="Lafayette Park Square"
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      >
        <ul>
          <DetailChip>Iloilo City</DetailChip>
          <DetailChip href="tel:0917">0917</DetailChip>
        </ul>
      </DetailPageHeader>,
    );

    expect(screen.getByRole("banner")).toHaveClass("bg-condo/8");
    expect(
      screen.getByRole("heading", { level: 1, name: "Lafayette Park Square" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Condo")).toBeInTheDocument();
    expect(screen.getByText("Iloilo City")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "0917" })).toHaveAttribute(
      "href",
      "tel:0917",
    );
  });

  it("should call edit and delete", () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(
      <DetailPageHeader
        panelClass=""
        badge={null}
        title="Unit 12B"
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(onEdit).toHaveBeenCalledOnce();
    expect(onDelete).toHaveBeenCalledOnce();
  });
});
