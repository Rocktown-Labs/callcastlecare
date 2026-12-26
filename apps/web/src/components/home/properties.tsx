import { HOME_PREORDER_DEPOSIT_CENTS } from "@callcastlecare/api";
import {
  HOME_EMPTY_CONTAINER_PRICE_CENTS,
  homeModels,
  homeColors,
  getHomePriceCents,
  homeConfigurationSchema,
} from "@callcastlecare/api/homes";
import type { HomeConfiguration } from "@callcastlecare/api/homes";
import { Button } from "@callcastlecare/ui/components/button";
import { Input } from "@callcastlecare/ui/components/input";
import { Label } from "@callcastlecare/ui/components/label";
import { useEffect, useState } from "react";

import { useHomeFeatures } from "@/lib/home-features";
import { getServerUrl } from "@/lib/server-url";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  currency: "USD",
  maximumFractionDigits: 0,
  style: "currency",
});
const money = (cents: number) => currencyFormatter.format(cents / 100);
const storageKey = "castlecare-home-cart-v1";
const depositLabel = money(HOME_PREORDER_DEPOSIT_CENTS);

const clearStoredCart = () => {
  try {
    localStorage.removeItem(storageKey);
  } catch {
    /* Nothing stored to clear. */
  }
};

const getCheckoutErrorMessage = (status: number, error: unknown) => {
  if (status === 422) {
    return "We could not verify that delivery address. Check the street, city, state, and ZIP, then try again.";
  }
  return typeof error === "string"
    ? error
    : "Please check your contact details and address.";
};

export default function PropertiesSection() {
  const homesEnabled = useHomeFeatures();
  const [configuration, setConfiguration] = useState<HomeConfiguration>({
    color: "white",
    emptyContainer: false,
    model: "residential",
  });
  const [inCart, setInCart] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  useEffect(() => {
    // Restore the saved cart after hydration; deferred so the effect body
    // does not set state synchronously (React Compiler rule).
    let active = true;
    queueMicrotask(() => {
      if (!active) {
        return;
      }
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) {
          const parsed = homeConfigurationSchema.safeParse(JSON.parse(raw));
          if (parsed.success) {
            setConfiguration(parsed.data);
            setInCart(true);
          }
        }
      } catch {
        /* An unavailable browser store does not prevent checkout. */
      }
    });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (homesEnabled && window.location.hash === "#homes") {
      document.querySelector("#homes")?.scrollIntoView();
    }
  }, [homesEnabled]);
  const change = (next: HomeConfiguration) => {
    setConfiguration(next);
    setInCart(false);
    clearStoredCart();
  };
  const addToCart = () => {
    setInCart(true);
    try {
      localStorage.setItem(storageKey, JSON.stringify(configuration));
    } catch {
      /* Keep the current cart in memory. */
    }
  };
  if (!homesEnabled) {
    return null;
  }
  const model =
    homeModels.find((item) => item.id === configuration.model) ?? homeModels[0];
  const homePriceCents = getHomePriceCents(configuration);
  return (
    <section
      id="homes"
      className="scroll-mt-24 border-t border-white/10 bg-slate-950 px-4 py-24 text-white"
    >
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-bold uppercase tracking-widest text-lime-300">
          CastleCare Homes
        </p>
        <h2 className="mt-3 text-4xl font-bold sm:text-5xl">
          A place to make your own.
        </h2>
        <p className="mt-4 max-w-2xl text-slate-300">
          Explore modular homes and commercial spaces. Configure your space and
          reserve it with a {depositLabel} preorder deposit.
        </p>
        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          <div className="space-y-6">
            <fieldset>
              <legend className="mb-3 font-semibold">Choose your space</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {homeModels.map((item) => (
                  <label
                    key={item.id}
                    className="cursor-pointer rounded-xl border border-white/20 p-4 has-checked:border-lime-300 has-checked:bg-lime-300/10"
                  >
                    <input
                      type="radio"
                      name="home-model"
                      checked={configuration.model === item.id}
                      onChange={() =>
                        change({ ...configuration, model: item.id })
                      }
                    />
                    <span className="ml-2 font-semibold">{item.name}</span>
                    <span className="mt-2 block text-sm text-slate-300">
                      {money(item.priceCents)}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="text-slate-300">{model.description}</p>
            <fieldset>
              <legend className="mb-3 font-semibold">Exterior color</legend>
              <div className="grid grid-cols-2 gap-3">
                {homeColors.map((item) => (
                  <label
                    key={item.id}
                    className="cursor-pointer rounded-xl border border-white/20 p-4 has-checked:border-lime-300"
                  >
                    <input
                      type="radio"
                      name="home-color"
                      checked={configuration.color === item.id}
                      onChange={() =>
                        change({ ...configuration, color: item.id })
                      }
                    />
                    <span className="ml-2">{item.name}</span>
                    <span className="block text-sm text-slate-400">
                      {item.priceCents
                        ? `+${money(item.priceCents)}`
                        : "Included"}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="flex items-start gap-3 rounded-xl border border-white/20 p-4">
              <input
                type="checkbox"
                checked={configuration.emptyContainer}
                onChange={(event) =>
                  change({
                    ...configuration,
                    emptyContainer: event.target.checked,
                  })
                }
              />
              <span>
                Empty container: +{money(HOME_EMPTY_CONTAINER_PRICE_CENTS)}
                <span className="block text-sm text-slate-400">
                  Additional space for customization
                </span>
              </span>
            </label>
          </div>
          <div className="rounded-3xl border border-white/15 bg-white/5 p-6 sm:p-8">
            <h3 className="text-2xl font-bold">Your CastleCare {model.name}</h3>
            <dl className="my-6 space-y-3">
              <div className="flex justify-between">
                <dt>Configured price</dt>
                <dd>{money(homePriceCents)}</dd>
              </div>
              <div className="flex justify-between text-lime-300">
                <dt>Preorder deposit due today</dt>
                <dd>{depositLabel}</dd>
              </div>
              <div className="flex justify-between text-sm text-slate-400">
                <dt>Remaining balance</dt>
                <dd>{money(homePriceCents - HOME_PREORDER_DEPOSIT_CENTS)}</dd>
              </div>
            </dl>
            {inCart ? (
              <form
                className="space-y-4"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  setBusy(true);
                  setErrorMessage("");
                  try {
                    const response = await fetch(
                      new URL("/api/v1/checkout/confirm", getServerUrl()),
                      {
                        body: JSON.stringify({
                          address: form.get("address"),
                          contact: {
                            email: form.get("email"),
                            name: form.get("name"),
                            phone: form.get("phone"),
                          },
                          items: [
                            {
                              homeConfiguration: configuration,
                              itemKind: "home_preorder",
                            },
                          ],
                          paymentOption: "pay_full",
                        }),
                        credentials: "include",
                        headers: { "Content-Type": "application/json" },
                        method: "POST",
                      }
                    );
                    const payload = (await response.json()) as {
                      checkoutUrl?: string;
                      error?: unknown;
                    };
                    if (!response.ok || !payload.checkoutUrl) {
                      throw new Error(
                        getCheckoutErrorMessage(response.status, payload.error)
                      );
                    }
                    window.location.assign(payload.checkoutUrl);
                  } catch (error) {
                    setErrorMessage(
                      error instanceof Error
                        ? error.message
                        : "Checkout failed. Please try again."
                    );
                    setBusy(false);
                  }
                }}
              >
                <p className="font-semibold text-lime-300">
                  1 home preorder in your cart
                </p>
                {(
                  [
                    ["name", "Full name", "text"],
                    ["email", "Email", "email"],
                    ["phone", "Phone", "tel"],
                    ["address", "Delivery address", "text"],
                  ] as const
                ).map(([name, label, type]) => (
                  <div key={name}>
                    <Label htmlFor={`home-${name}`}>{label}</Label>
                    <Input
                      id={`home-${name}`}
                      name={name}
                      type={type}
                      required
                      className="mt-1 bg-slate-900"
                    />
                  </div>
                ))}
                {errorMessage ? (
                  <p role="alert" className="text-red-300">
                    {errorMessage}
                  </p>
                ) : null}
                <Button
                  type="submit"
                  disabled={busy}
                  className="w-full bg-lime-300 text-slate-950"
                >
                  {busy
                    ? "Opening Stripe…"
                    : `Pay ${depositLabel} deposit with Stripe`}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setInCart(false);
                    clearStoredCart();
                  }}
                >
                  Remove from cart
                </Button>
              </form>
            ) : (
              <Button
                onClick={addToCart}
                className="w-full bg-lime-300 text-slate-950"
              >
                Add preorder to cart
              </Button>
            )}
            <p className="mt-4 text-xs leading-5 text-slate-400">
              The deposit reserves your selected configuration. The remaining
              balance is arranged separately. Delivery timing and site
              requirements will be confirmed with you.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
