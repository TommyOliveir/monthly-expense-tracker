import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NAV_GROUPS } from "../navItems";
import { splitNavGroups } from "../utils/featureUsage";
import { NavGroupList } from "./NavGroupList";

const newOwnerGroups = splitNavGroups(NAV_GROUPS, {
  guests: false,
  utilities: false,
  maintenance: false,
});

describe("NavGroupList", () => {
  it("should keep the optional pages behind a closed More", () => {
    render(<NavGroupList groups={newOwnerGroups} pathname="/dashboard" />);

    const more = screen.getByRole("button", { name: "More" });
    expect(more).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("link", { name: /Utilities/ }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Payments" })).toBeInTheDocument();
  });

  it("should show the optional pages with what they are for when More opens", () => {
    render(<NavGroupList groups={newOwnerGroups} pathname="/dashboard" />);

    fireEvent.click(screen.getByRole("button", { name: "More" }));

    expect(screen.getByRole("button", { name: "More" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("link", { name: /Utilities/ })).toHaveTextContent(
      "UtilitiesSub-meters and internet",
    );
    expect(screen.getByRole("link", { name: /Guests/ })).toHaveAttribute(
      "href",
      "/guests",
    );
  });

  it("should open More on one of its pages, and still let the owner close it", () => {
    render(<NavGroupList groups={newOwnerGroups} pathname="/maintenance" />);

    expect(screen.getByRole("link", { name: /Maintenance/ })).toHaveAttribute(
      "aria-current",
      "page",
    );

    fireEvent.click(screen.getByRole("button", { name: "More" }));

    expect(
      screen.queryByRole("link", { name: /Maintenance/ }),
    ).not.toBeInTheDocument();
  });

  it("should have no More once every page is in the main list", () => {
    render(<NavGroupList groups={NAV_GROUPS} pathname="/dashboard" />);

    expect(
      screen.queryByRole("button", { name: "More" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Maintenance" }),
    ).toBeInTheDocument();
  });
});
