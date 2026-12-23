// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PRESSURE_WASHING_DRAFT_STORAGE_KEY } from "@/lib/pressure-washing/draft";
import { bookingTimeSlots } from "@/lib/scheduling";

import BookingWizard, { getStepOrder } from "./booking-wizard";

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

describe("getStepOrder", () => {
  it("keeps the legacy order without pressure washing", () => {
    expect(getStepOrder(["lawncare"])).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("puts details, products, and plans before contact with pressure washing", () => {
    expect(getStepOrder(["laundry", "pressure-washing"])).toEqual([
      0, 2, 3, 4, 1, 5,
    ]);
  });
});

describe("BookingWizard with pressure washing", () => {
  beforeEach(() => {
    window.localStorage.clear();
    navigate.mockClear();
    session.current = null;
  });

  it("shows the price on Details before asking for contact details", async () => {
    mockFetch();
    renderPressureWashingWizard();

    clickContinue();

    expect(
      await screen.findByTestId("pressure-washing-configurator")
    ).toBeTruthy();
    expect(screen.queryByPlaceholderText("Your name")).toBeNull();

    fillDrivewayDetails();

    const summary = screen.getByTestId("pressure-washing-summary");
    expect(summary.textContent).toContain("Curb Reset Standard");
    expect(summary.textContent).toContain("$199");
  });

  it("blocks Details when there is no outdoor spigot", async () => {
    mockFetch();
    renderPressureWashingWizard();
    clickContinue();
    await screen.findByTestId("pressure-washing-configurator");

    fillDrivewayDetails();
    fireEvent.click(screen.getByRole("button", { name: "Spigot No" }));
    expect(screen.getByText(/call or text us/iu)).toBeTruthy();

    clickContinue();

    expect(
      await screen.findByTestId("pressure-washing-configurator")
    ).toBeTruthy();
    expect(screen.queryByPlaceholderText("Your name")).toBeNull();
  });

  it("persists the draft locally and never syncs it to the quote-request API", async () => {
    const fetchMock = mockFetch();
    renderPressureWashingWizard();
    clickContinue();
    await screen.findByTestId("pressure-washing-configurator");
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

const walkToInvoice = async () => {
  renderPressureWashingWizard();
  clickContinue();
  await screen.findByTestId("pressure-washing-configurator");
  fillDrivewayDetails();
  clickContinue();
  await waitFor(() => {
    expect(screen.queryByTestId("pressure-washing-configurator")).toBeNull();
  });
  // Products: the price comes from the configurator, so just continue.
  clickContinue();
  // Plans: combos and subscriptions are hidden with pressure washing.
  clickContinue();
  fireEvent.change(await screen.findByPlaceholderText("Your name"), {
    target: { value: "Pat Example" },
  });
  fireEvent.change(screen.getByPlaceholderText("(501) 555-0123"), {
    target: { value: "5015550123" },
  });
  fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
    target: { value: "pat@example.invalid" },
  });
  clickContinue();
  return await screen.findByTestId("pressure-washing-invoice-note");
};

describe("BookingWizard pressure washing invoice", () => {
  beforeEach(() => {
    window.localStorage.clear();
    navigate.mockClear();
    session.current = null;
    vi.stubGlobal(
      "URL",
      Object.assign(URL, {
        createObjectURL: vi.fn(() => "blob:mock-photo"),
        revokeObjectURL: vi.fn(),
      })
    );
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

    clickContinue();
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
