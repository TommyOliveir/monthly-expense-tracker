import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { makeProperty } from "@/features/rentals/property/test-fixtures/propertyFixtures";
import { getGettingStartedSteps } from "../utils/gettingStarted";
import { GettingStartedCard } from "./GettingStartedCard";

describe("GettingStartedCard", () => {
  it("should tick the done steps and offer a button for the next one", () => {
    render(
      <GettingStartedCard
        steps={getGettingStartedSteps([makeProperty()], 0)}
      />,
    );

    const card = screen.getByRole("region", { name: "Get started" });
    expect(card).toHaveTextContent("2 of 4 done");
    expect(screen.getByText("Add your property")).toHaveTextContent(
      "Add your property (done)",
    );
    expect(screen.getByRole("link", { name: "Add tenant" })).toHaveAttribute(
      "href",
      "/tenants",
    );
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });
});
