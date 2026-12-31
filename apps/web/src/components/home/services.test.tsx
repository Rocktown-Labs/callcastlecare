// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import ServicesSection from "./services";

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...(actual as object),
    Link: ({ children }: { children?: ReactNode }) => (
      <a href="/">{children}</a>
    ),
  };
});

describe("ServicesSection laundry card", () => {
  it("shows $75 per order with no stale $40 or /load copy", () => {
    render(<ServicesSection />);

    const laundryHeading = screen.getByRole("heading", { name: "Laundry" });
    const card = laundryHeading.closest("article");

    expect(card).not.toBeNull();
    expect(card?.textContent).toContain("$75 per order");
    expect(card?.textContent).toContain("Bedding $125 per order");
    expect(card?.textContent).not.toMatch(/\$40|\/load/iu);
  });
});
