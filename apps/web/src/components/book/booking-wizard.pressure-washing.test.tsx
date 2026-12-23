import { fireEvent, render, screen, waitFor } from "@testing-library/react";
// @vitest-environment jsdom
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  createEmptyPressureWashingDraft,
  PRESSURE_WASHING_DRAFT_STORAGE_KEY,
} from "@/lib/pressure-washing/draft";
import { countAvailablePressureWashingPhotos } from "@/lib/pressure-washing/photo-store";
import { bookingTimeSlots } from "@/lib/scheduling";

import BookingWizard from "./booking-wizard";

const futureDateValue = () => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 7);
  return date.toISOString().slice(0, 10);
};

const navigate = vi.hoisted(() => vi.fn());
const session = vi.hoisted(() => ({
  current: null as null | { user: { email: string; id: string } },
}));

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...(actual as object),
    Link: ({ children, to }: { children: ReactNode; to: string }) => (
      <a href={to}>{children}</a>
    ),
    useNavigate: () => navigate,
  };
});

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    useSession: () => ({ data: session.current, isPending: false }),
  },
}));

const requestUrl = (input: RequestInfo | URL) => {
  if (typeof input === "string") {
    return input;
  }
  if (input instanceof URL) {
    return input.href;
  }
  return input.url;
};

const mockFetch = () => {
  const fetchMock = vi.fn((input: RequestInfo | URL) => {
    const url = requestUrl(input);
    if (url.includes("/api/v1/locations/availability")) {
      return Promise.resolve(
        Response.json({
          availableSlots: [...bookingTimeSlots],
          bookedSlots: [],
          nextAvailableSlot: bookingTimeSlots[0] ?? null,
        })
      );
    }
    if (url.includes("/api/v1/checkout/settings")) {
      return Promise.resolve(Response.json({ allowCashCheckout: true }));
    }
    return Promise.resolve(Response.json({ suggestions: [] }));
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

const calledPaths = (fetchMock: ReturnType<typeof mockFetch>) =>
  fetchMock.mock.calls.map(([input]) => {
    const url = requestUrl(input);
    return url.startsWith("http") || url.startsWith("/")
      ? new URL(url, "http://localhost").pathname
      : url;
  });

const clickContinue = () => {
  const [button] = screen.getAllByRole("button", { name: /continue/iu });
  if (!button) {
    throw new Error("Continue button was not rendered.");
  }
  fireEvent.click(button);
};

const confirm = () =>
  fireEvent.click(
    screen.getByRole("button", { name: /confirm prototype booking/iu })
  );

const renderPressureWashingWizard = () =>
  render(
    <BookingWizard
      initialAddress="100 Example Ave, Searcy, AR"
      initialDate={futureDateValue()}
      initialServices={["pressure-washing"]}
      initialTimeSlot="10:00 AM - 12:00 PM"
    />
  );

const fillDrivewayDetails = () => {
  fireEvent.click(screen.getByRole("button", { name: /^driveway/iu }));
  fireEvent.click(screen.getByRole("button", { name: /2-car/iu }));
  fireEvent.click(screen.getByRole("button", { name: /^concrete$/iu }));
  fireEvent.click(screen.getByRole("button", { name: /^no$/iu }));
  fireEvent.click(
    screen.getByRole("checkbox", { name: /cars will be moved/iu })
  );
  fireEvent.click(screen.getByRole("button", { name: "Spigot Yes" }));
};

const fillContact = async () => {
  fireEvent.change(await screen.findByPlaceholderText("Your name"), {
    target: { value: "Pat Example" },
  });
  fireEvent.change(screen.getByPlaceholderText("(501) 555-0123"), {
    target: { value: "5015550123" },
  });
  fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
    target: { value: "pat@example.invalid" },
  });
};

/** Standard order: Schedule, then Contact, then Details. */
const goToDetails = async () => {
  clickContinue();
  await fillContact();
  clickContinue();
  return await screen.findByTestId("pressure-washing-configurator");
};

describe("BookingWizard with pressure washing", () => {
  beforeEach(() => {
    window.localStorage.clear();
    navigate.mockClear();
    session.current = null;
  });

  it("follows Schedule, Contact, Details and prices live inside Details", async () => {
    mockFetch();
    renderPressureWashingWizard();

    clickContinue();
    // Contact comes before Details, like every other service.
    expect(await screen.findByPlaceholderText("Your name")).toBeTruthy();
    expect(screen.queryByTestId("pressure-washing-configurator")).toBeNull();

    await fillContact();
    clickContinue();
    expect(
      await screen.findByTestId("pressure-washing-configurator")
    ).toBeTruthy();

    fillDrivewayDetails();

    const summary = screen.getByTestId("pressure-washing-summary");
    expect(summary.textContent).toContain("Curb Reset Standard");
    expect(summary.textContent).toContain("$199");
  });

  it("blocks Details when there is no outdoor spigot", async () => {
    mockFetch();
    renderPressureWashingWizard();
    await goToDetails();

    fillDrivewayDetails();
    fireEvent.click(screen.getByRole("button", { name: "Spigot No" }));
    expect(screen.getByText(/call or text us/iu)).toBeTruthy();

    clickContinue();

    expect(
      await screen.findByTestId("pressure-washing-configurator")
    ).toBeTruthy();
  });

  it("persists the draft locally and never syncs it to the quote-request API", async () => {
    const fetchMock = mockFetch();
    renderPressureWashingWizard();
    await goToDetails();
    fillDrivewayDetails();

    await waitFor(() => {
      const stored = JSON.parse(
        window.localStorage.getItem(PRESSURE_WASHING_DRAFT_STORAGE_KEY) ?? "{}"
      ) as { driveway?: { preset?: string }; scope?: string };
      expect(stored.scope).toBe("driveway");
      expect(stored.driveway?.preset).toBe("two-car");
    });

    clickContinue();
    await waitFor(() => {
      expect(screen.queryByTestId("pressure-washing-configurator")).toBeNull();
    });

    expect(calledPaths(fetchMock)).not.toContain(
      "/api/v1/checkout/quote-request"
    );
    expect(calledPaths(fetchMock)).not.toContain("/api/v1/checkout/session");
  });
});

const readStoredPressureWashing = () =>
  JSON.parse(
    window.localStorage.getItem(PRESSURE_WASHING_DRAFT_STORAGE_KEY) ?? "{}"
  ) as {
    driveway?: { preset?: string };
    photos?: { id: string }[];
    scope?: string;
  };

const renderFromHero = (services: ("lawncare" | "pressure-washing")[]) =>
  render(
    <BookingWizard
      initialAddress="100 Example Ave, Searcy, AR"
      initialDate={futureDateValue()}
      initialServices={services}
      initialStep="contact"
      initialTimeSlot="10:00 AM - 12:00 PM"
    />
  );

describe("BookingWizard pressure washing accordion", () => {
  beforeEach(() => {
    window.localStorage.clear();
    navigate.mockClear();
    session.current = null;
  });

  it("opens Details after Contact from the Hero with the accordion open and a fresh draft", async () => {
    mockFetch();
    // A stale answer from an earlier visit must not leak into a new booking.
    const stale = createEmptyPressureWashingDraft();
    window.localStorage.setItem(
      PRESSURE_WASHING_DRAFT_STORAGE_KEY,
      JSON.stringify({
        ...stale,
        driveway: { ...stale.driveway, preset: "three-car" },
        scope: "driveway",
      })
    );

    renderFromHero(["pressure-washing"]);
    await fillContact();
    clickContinue();

    expect(
      screen.getByRole("button", {
        name: /tell us about the pressure washing/iu,
      })
    ).toBeTruthy();
    expect(
      await screen.findByTestId("pressure-washing-configurator")
    ).toBeTruthy();
    expect(
      screen.queryByTestId("pressure-washing-summary")?.textContent ?? ""
    ).not.toContain("$279");
    await waitFor(() => {
      expect(readStoredPressureWashing().scope).toBe("");
    });
  });

  it("switches cleanly between bundled lawncare and pressure washing", async () => {
    mockFetch();
    renderFromHero(["lawncare", "pressure-washing"]);
    await fillContact();
    clickContinue();

    // Lawncare is first, so it opens first.
    expect(
      await screen.findByText("Maintained and ready for a clean cut.")
    ).toBeTruthy();
    expect(screen.queryByTestId("pressure-washing-configurator")).toBeNull();

    fireEvent.click(
      screen.getByRole("button", {
        name: /tell us about the pressure washing/iu,
      })
    );
    expect(
      await screen.findByTestId("pressure-washing-configurator")
    ).toBeTruthy();
    expect(
      screen.queryByText("Maintained and ready for a clean cut.")
    ).toBeNull();

    fillDrivewayDetails();

    fireEvent.click(
      screen.getByRole("button", { name: /how tall is the grass/iu })
    );
    expect(screen.queryByTestId("pressure-washing-configurator")).toBeNull();
    expect(
      screen.getByText("Maintained and ready for a clean cut.")
    ).toBeTruthy();

    // Answers survive switching back.
    fireEvent.click(
      screen.getByRole("button", {
        name: /tell us about the pressure washing/iu,
      })
    );
    const summary = await screen.findByTestId("pressure-washing-summary");
    expect(summary.textContent).toContain("$199");
  });

  it("opens the pressure washing accordion when its answers block Details", async () => {
    mockFetch();
    renderFromHero(["lawncare", "pressure-washing"]);
    await fillContact();
    clickContinue();
    await screen.findByText("Maintained and ready for a clean cut.");

    clickContinue();

    expect(
      await screen.findByTestId("pressure-washing-configurator")
    ).toBeTruthy();
  });

  it("clears the pressure washing draft and photos with Clear booking", async () => {
    mockFetch();
    renderFromHero(["pressure-washing"]);
    await fillContact();
    clickContinue();
    await screen.findByTestId("pressure-washing-configurator");
    fillDrivewayDetails();
    fireEvent.change(screen.getByLabelText("Add pressure washing photos"), {
      target: {
        files: [new File(["x"], "driveway.jpg", { type: "image/jpeg" })],
      },
    });

    let photos: { id: string }[] = [];
    await waitFor(() => {
      const stored = readStoredPressureWashing();
      expect(stored.scope).toBe("driveway");
      photos = stored.photos ?? [];
      expect(photos).toHaveLength(1);
    });
    expect(countAvailablePressureWashingPhotos(photos)).toBe(1);

    fireEvent.click(screen.getByRole("button", { name: /clear booking/iu }));

    expect(countAvailablePressureWashingPhotos(photos)).toBe(0);
    await waitFor(() => {
      const stored = readStoredPressureWashing();
      expect(stored.scope ?? "").toBe("");
      expect(stored.photos ?? []).toHaveLength(0);
    });
  });
});

const walkToInvoice = async () => {
  renderPressureWashingWizard();
  await goToDetails();
  fillDrivewayDetails();
  clickContinue();
  await waitFor(() => {
    expect(screen.queryByTestId("pressure-washing-configurator")).toBeNull();
  });
  // Products: the price comes from the configurator, so just continue.
  clickContinue();
  // Plans: combos and subscriptions are hidden with pressure washing.
  clickContinue();
  return await screen.findByTestId("pressure-washing-invoice-note");
};

describe("BookingWizard pressure washing invoice", () => {
  beforeEach(() => {
    window.localStorage.clear();
    navigate.mockClear();
    session.current = null;
  });

  it("hides cash later for new customers", async () => {
    mockFetch();
    await walkToInvoice();
    expect(
      screen.getByRole("button", { name: /deposit now, invoice later/iu })
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /pay in full today/iu })
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /deposit now, cash later/iu })
    ).toBeNull();
  });

  it("offers cash later to returning customers", async () => {
    session.current = {
      user: { email: "returning@example.invalid", id: "user_1" },
    };
    mockFetch();
    await walkToInvoice();
    expect(
      screen.getByRole("button", { name: /deposit now, cash later/iu })
    ).toBeTruthy();
  });

  it("needs a photo and the prep checklist, then confirms without a checkout call", async () => {
    const fetchMock = mockFetch();
    await walkToInvoice();
    fireEvent.click(
      screen.getByRole("button", { name: /deposit now, invoice later/iu })
    );
    fireEvent.click(screen.getByRole("button", { name: /^none$/iu }));
    confirm();
    expect(
      await screen.findByText(/add at least 1 photo before you confirm/iu)
    ).toBeTruthy();
    expect(screen.queryByTestId("prototype-booking-confirmation")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /back to details/iu }));
    await screen.findByTestId("pressure-washing-configurator");
    fireEvent.change(screen.getByLabelText("Add pressure washing photos"), {
      target: {
        files: [new File(["x"], "driveway.jpg", { type: "image/jpeg" })],
      },
    });
    for (const label of [
      /cars moved off the driveway/iu,
      /windows and doors closed/iu,
      /pets inside/iu,
      /gates unlocked/iu,
    ]) {
      fireEvent.click(screen.getByRole("checkbox", { name: label }));
    }
    expect(
      await screen.findByRole("button", { name: /remove driveway\.jpg/iu })
    ).toBeTruthy();

    // Details, Products, Plans, then back on Invoice.
    clickContinue();
    clickContinue();
    clickContinue();
    await screen.findByTestId("pressure-washing-invoice-note");
    confirm();

    expect(
      await screen.findByTestId("prototype-booking-confirmation")
    ).toBeTruthy();
    const paths = calledPaths(fetchMock);
    expect(paths).not.toContain("/api/v1/checkout/quote-request");
    expect(paths.some((path) => path.includes("/checkout/session"))).toBe(
      false
    );
  });
});
