// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createEmptyPressureWashingDraft,
  PRESSURE_WASHING_DRAFT_STORAGE_KEY,
} from "@/lib/pressure-washing/draft";
import { bookingTimeSlots } from "@/lib/scheduling";

import HeroSection from "./hero";

const navigate = vi.hoisted(() => vi.fn());

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...(actual as object),
    Link: ({
      children,
      search,
    }: {
      children: ReactNode;
      search: { heroGrid: string };
    }) => <a href={`/?heroGrid=${search.heroGrid}`}>{children}</a>,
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

  it.each([
    ["A", "grid-cols-4"],
    ["B", "grid-cols-2"],
  ] as const)("uses the %s grid layout", (variant, className) => {
    render(<HeroSection heroGrid={variant} />);
    const grid = screen.getByTestId("hero-service-grid");
    expect(grid.className).toContain(className);
    expect(screen.getByTestId("hero-grid-toggle").textContent).toContain(
      "Prototype layout"
    );
  });

  it("opens the shared configurator when pressure washing is picked and saves the draft", async () => {
    render(<HeroSection />);
    expect(screen.queryByTestId("pressure-washing-configurator")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /pressure washing/iu }));
    expect(screen.getByTestId("pressure-washing-configurator")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /^driveway/iu }));
    fireEvent.click(screen.getByRole("button", { name: /1-car/iu }));

    expect(
      screen.getByTestId("pressure-washing-summary").textContent
    ).toContain("$149");
    await waitFor(() => {
      const stored = JSON.parse(
        window.localStorage.getItem(PRESSURE_WASHING_DRAFT_STORAGE_KEY) ?? "{}"
      ) as { driveway?: { preset?: string }; scope?: string };
      expect(stored.scope).toBe("driveway");
      expect(stored.driveway?.preset).toBe("one-car");
    });
  });

  it("restores a saved draft so the Hero and /book stay in sync", async () => {
    const saved = createEmptyPressureWashingDraft();
    window.localStorage.setItem(
      PRESSURE_WASHING_DRAFT_STORAGE_KEY,
      JSON.stringify({
        ...saved,
        driveway: { ...saved.driveway, preset: "three-car" },
        scope: "driveway",
      })
    );
    render(<HeroSection />);
    fireEvent.click(screen.getByRole("button", { name: /pressure washing/iu }));

    await waitFor(() => {
      expect(
        screen.getByTestId("pressure-washing-summary").textContent
      ).toContain("$279");
    });
  });
  it.each([
    [["pressure-washing"], "details"],
    [["laundry", "pressure-washing"], "details"],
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
