// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { bookingTimeSlots } from "@/lib/scheduling";

import HeroSection from "./hero";

const navigate = vi.hoisted(() => vi.fn());

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...(actual as object),
    useNavigate: () => navigate,
  };
});

const mockFetch = () => {
  const fetchMock = vi.fn((input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : String(input);
    if (url.includes("/api/v1/locations/availability")) {
      return Promise.resolve(
        Response.json({
          availableSlots: [...bookingTimeSlots],
          bookedSlots: [],
          nextAvailableSlot: bookingTimeSlots[0] ?? null,
        })
      );
    }
    return Promise.resolve(Response.json({ suggestions: [] }));
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

describe("HeroSection", () => {
  beforeEach(() => {
    window.localStorage.clear();
    navigate.mockClear();
    mockFetch();
  });

  it("shows all 4 services in one row with no layout toggle", () => {
    render(<HeroSection />);
    const grid = screen.getByTestId("hero-service-grid");
    expect(grid.className).toContain("grid-cols-4");
    expect(grid.querySelectorAll("button")).toHaveLength(4);
    expect(screen.queryByText("Prototype layout")).toBeNull();
  });

  it("only highlights the pressure washing tile; the configurator lives in /book", () => {
    render(<HeroSection />);
    const tile = screen.getByRole("button", { name: /pressure washing/iu });
    expect(tile.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(tile);

    expect(tile.getAttribute("aria-pressed")).toBe("true");
    expect(screen.queryByTestId("pressure-washing-configurator")).toBeNull();
    expect(screen.queryByTestId("pressure-washing-summary")).toBeNull();
  });

  it.each([
    [["pressure-washing"], "contact"],
    [["laundry", "pressure-washing"], "contact"],
    [["laundry"], "contact"],
  ] as const)("sends %j to the %s step", async (services, step) => {
    render(<HeroSection />);
    for (const service of services) {
      fireEvent.click(
        screen.getByRole("button", {
          name: service === "laundry" ? /laundry/iu : /pressure washing/iu,
        })
      );
    }
    fireEvent.change(
      screen.getByPlaceholderText("123 Main St, Little Rock, AR"),
      { target: { value: "100 Example Ave, Searcy, AR" } }
    );
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + 7);
    const [dateInput] = document.querySelectorAll('input[type="date"]');
    if (!dateInput) {
      throw new Error("Date input was not rendered.");
    }
    fireEvent.change(dateInput, {
      target: { value: date.toISOString().slice(0, 10) },
    });
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: bookingTimeSlots[0] },
    });
    fireEvent.click(screen.getByRole("button", { name: /get quote/iu }));

    await waitFor(() => {
      expect(navigate).toHaveBeenCalledWith(
        expect.objectContaining({
          search: expect.objectContaining({
            services: services.join(","),
            step,
          }),
          to: "/book",
        })
      );
    });
  });
});
