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
    if (url.includes("/api/v1/media/booking-upload")) {
      return Promise.resolve(
        Response.json({
          mediaAssetId: 42,
          ok: true,
          storagePath:
            "callcastlecare-media/quote-test/pressure_washing_intake/1-driveway.jpg",
        })
      );
    }
    if (url.includes("/api/v1/checkout/quote-request")) {
      return Promise.resolve(
        Response.json({
          quoteAccessToken: "test-quote-access-token-1234",
          saved: true,
        })
      );
    }
    if (url.includes("/api/v1/checkout/confirm")) {
      return Promise.resolve(
        Response.json({
          checkoutUrl: "https://checkout.stripe.test/session",
        })
      );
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
  fireEvent.click(screen.getByRole("button", { name: /^pay \$/iu }));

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

  it("persists the draft locally and syncs it to the quote-request API", async () => {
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
    expect(await screen.findByText("Choose products")).toBeTruthy();

    expect(calledPaths(fetchMock)).toContain("/api/v1/checkout/quote-request");
    expect(calledPaths(fetchMock)).not.toContain("/api/v1/checkout/session");
    const quoteCall = fetchMock.mock.calls.findLast(([input]) =>
      requestUrl(input).includes("/api/v1/checkout/quote-request")
    );
    expect(quoteCall).toBeTruthy();
    if (!quoteCall) {
      throw new Error("Expected a quote-request call");
    }
    const body = JSON.parse(String((quoteCall[1] as RequestInit).body)) as {
      payload?: { pressureWashing?: { scope?: string } };
    };
    expect(body.payload?.pressureWashing?.scope).toBe("driveway");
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
      await screen.findByRole("button", {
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
  expect(await screen.findByText("Choose products")).toBeTruthy();
  // Products: the price comes from the configurator, so just continue.
  clickContinue();
  expect(await screen.findByText("Subscription options")).toBeTruthy();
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
      screen.getByRole("button", { name: /remaining balance/iu })
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /pay in full today/iu })
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: /cash later/iu })).toBeNull();
  });

  it("offers cash later to returning customers", async () => {
    session.current = {
      user: { email: "returning@example.invalid", id: "user_1" },
    };
    mockFetch();
    await walkToInvoice();
    expect(screen.getByRole("button", { name: /cash later/iu })).toBeTruthy();
  });

  it("needs a photo and the prep checklist, then confirms through checkout with uploaded photos", async () => {
    const fetchMock = mockFetch();
    await walkToInvoice();
    fireEvent.click(
      screen.getByRole("button", { name: /remaining balance/iu })
    );
    fireEvent.click(screen.getByRole("button", { name: /^none$/iu }));
    confirm();
    expect(
      await screen.findByText(/add at least 1 photo before you confirm/iu)
    ).toBeTruthy();
    expect(calledPaths(fetchMock)).not.toContain("/api/v1/checkout/confirm");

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

    // Details uploads the photo, then Products, Plans, and back on Invoice.
    clickContinue();
    expect(await screen.findByText("Choose products")).toBeTruthy();
    clickContinue();
    expect(await screen.findByText("Subscription options")).toBeTruthy();
    clickContinue();
    await screen.findByTestId("pressure-washing-invoice-note");
    expect(calledPaths(fetchMock)).toContain("/api/v1/media/booking-upload");
    confirm();

    await waitFor(() => {
      expect(calledPaths(fetchMock)).toContain("/api/v1/checkout/confirm");
    });
    const confirmCall = fetchMock.mock.calls.find(([input]) =>
      requestUrl(input).includes("/api/v1/checkout/confirm")
    );
    expect(confirmCall).toBeTruthy();
    if (!confirmCall) {
      throw new Error("Expected a checkout confirm call");
    }
    const body = JSON.parse(String((confirmCall[1] as RequestInit).body)) as {
      items?: {
        itemKind?: string;
        pressureWashing?: {
          photoMediaIds?: number[];
          photoPaths?: string[];
          prepChecklistAccepted?: boolean;
        };
      }[];
      paymentOption?: string;
      quoteAccessToken?: string;
      trackingId?: string;
    };
    expect(body.paymentOption).toBe("deposit_invoice");
    expect(body.trackingId).toBe(
      window.localStorage.getItem("callcastlecare.quote-request-id.v1")
    );
    expect(body.trackingId).toBeTruthy();
    expect(body.quoteAccessToken).toBe("test-quote-access-token-1234");
    expect(body.items?.[0]?.itemKind).toBe("pressure_washing");
    expect(body.items?.[0]?.pressureWashing?.photoMediaIds).toEqual([42]);
    expect(body.items?.[0]?.pressureWashing?.photoPaths).toEqual([
      "callcastlecare-media/quote-test/pressure_washing_intake/1-driveway.jpg",
    ]);
    expect(body.items?.[0]?.pressureWashing?.prepChecklistAccepted).toBe(true);
  });
});
