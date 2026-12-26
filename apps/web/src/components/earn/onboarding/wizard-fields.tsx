import { Input } from "@callcastlecare/ui/components/input";
import { Label } from "@callcastlecare/ui/components/label";
import { cn } from "@callcastlecare/ui/lib/utils";
import type { LucideIcon } from "lucide-react";
import { Car, Check } from "lucide-react";
import type { ChangeEvent } from "react";
import { useEffect, useState } from "react";
import { z } from "zod";

import type { RadarAddressSuggestion } from "@/components/home/use-radar-address-autocomplete";

const minVehicleSearchLength = 5;
const nhtsaVehicleResponseSchema = z.object({
  Results: z.array(
    z.object({
      Make_Name: z.string(),
      Model_ID: z.number().optional(),
      Model_Name: z.string(),
    })
  ),
});

export interface VehicleOption {
  id: string;
  label: string;
  make: string;
  model: string;
  year: string;
}

type VehicleSearchStatus = "idle" | "loading" | "ready" | "error";

const getStringField = (source: Record<string, unknown>, key: string) =>
  typeof source[key] === "string" ? source[key] : "";

export const parseAddressString = (address: string) => {
  const zipMatch = address.match(/\b(?<zip>\d{5})(?:-\d{4})?\b/u);
  const zip = zipMatch?.groups?.zip ?? "";

  // Only trust a two-letter token when it is tied to the ZIP or closes the
  // final comma segment, so street suffixes ("St", "Dr") are not read as states.
  const stateMatch =
    address.match(/\b(?<state>[A-Z]{2})\s+\d{5}(?:-\d{4})?\b/iu) ??
    address.match(/,\s*(?<state>[A-Z]{2})\s*$/iu);
  const state = stateMatch?.groups?.state?.toUpperCase() ?? "";

  let city = "";
  let streetAddress = address;

  const parts = address.split(",").map((part) => part.trim());
  if (parts.length >= 3) {
    streetAddress = parts[0] ?? address;
    city = parts[1] ?? "";
  } else if (parts.length === 2) {
    streetAddress = parts[0] ?? address;
    const cityStatePart = parts[1] ?? "";
    const cleanCity = cityStatePart
      .replace(/\b[A-Z]{2}\b/iu, "")
      .replace(/\b\d{5}(?:-\d{4})?\b/u, "")
      .trim();
    if (cleanCity) {
      city = cleanCity;
    }
  }

  return { city, state, streetAddress, zip };
};

const getNestedRaw = (raw: Record<string, unknown>) =>
  typeof raw.raw === "object" && raw.raw !== null
    ? (raw.raw as Record<string, unknown>)
    : {};

const getRawField = (
  raw: Record<string, unknown>,
  nestedRaw: Record<string, unknown>,
  ...keys: string[]
) => {
  for (const key of keys) {
    const val = getStringField(raw, key) || getStringField(nestedRaw, key);
    if (val) {
      return val;
    }
  }
  return "";
};

export const getParsedAddressParts = (suggestion: RadarAddressSuggestion) => {
  const raw = suggestion.raw ?? {};
  const nestedRaw = getNestedRaw(raw);

  const numberStr = getRawField(raw, nestedRaw, "number");
  const streetStr = getRawField(raw, nestedRaw, "street");
  const streetCombined =
    numberStr && streetStr ? `${numberStr} ${streetStr}` : streetStr;

  const city = getRawField(raw, nestedRaw, "city");
  const state = getRawField(raw, nestedRaw, "stateCode", "state");
  const zip = getRawField(raw, nestedRaw, "postalCode", "zip");

  const fallback = parseAddressString(suggestion.label);
  const finalState = state.length === 2 ? state.toUpperCase() : fallback.state;

  return {
    city: city || fallback.city,
    state: finalState,
    streetAddress:
      streetCombined ||
      getStringField(raw, "streetAddress") ||
      fallback.streetAddress ||
      suggestion.label,
    zip: zip || fallback.zip,
  };
};

export const FieldError = ({ children }: { children?: string }) =>
  children ? (
    <p className="mt-2 text-xs font-medium text-red-200">{children}</p>
  ) : null;

export const WizardInput = ({
  error,
  icon: Icon,
  label,
  ...props
}: React.ComponentProps<typeof Input> & {
  error?: string;
  icon: LucideIcon;
  label: string;
}) => (
  <div>
    <Label className="text-white/72" htmlFor={props.id}>
      {label}
    </Label>
    <div className="relative mt-2">
      <Icon
        aria-hidden="true"
        className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/35"
      />
      <Input
        {...props}
        aria-invalid={error ? true : undefined}
        className={cn(
          "h-11 rounded-2xl border-white/10 bg-white/[0.06] pl-10 text-white placeholder:text-white/30",
          error && "border-red-300/60"
        )}
      />
    </div>
    <FieldError>{error}</FieldError>
  </div>
);

const getVehicleQueryParts = (query: string) => {
  const normalized = query.trim().replaceAll(/\s+/gu, " ");
  const yearMatch = normalized.match(/\b(?<year>19[8-9]\d|20\d{2})\b/u);
  const { year } = yearMatch?.groups ?? {};

  if (!year) {
    return null;
  }

  const words = normalized.replace(year, "").trim().split(" ").filter(Boolean);

  const [make, ...modelParts] = words;
  if (!make) {
    return null;
  }

  return {
    make,
    modelQuery: modelParts.join(" ").toLowerCase(),
    year,
  };
};

const getNhtsaVehicleOptions = async (
  query: string,
  signal: AbortSignal
): Promise<VehicleOption[]> => {
  const parts = getVehicleQueryParts(query);
  if (!parts || Number(parts.year) < 1996) {
    return [];
  }

  const url = new URL(
    `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/${encodeURIComponent(
      parts.make
    )}/modelyear/${parts.year}`
  );
  url.searchParams.set("format", "json");

  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error("Vehicle lookup failed");
  }

  const payload = nhtsaVehicleResponseSchema.parse(await response.json());
  const seen = new Set<string>();

  return payload.Results.flatMap((item) => {
    const make = item.Make_Name.trim();
    const model = item.Model_Name.trim();
    const haystack = `${make} ${model}`.toLowerCase();

    if (parts.modelQuery && !haystack.includes(parts.modelQuery)) {
      return [];
    }

    const id = `${parts.year}-${make}-${model}`.toLowerCase();
    if (seen.has(id)) {
      return [];
    }
    seen.add(id);

    return [
      {
        id,
        label: `${parts.year} ${make} ${model}`,
        make,
        model,
        year: parts.year,
      },
    ];
  }).slice(0, 8);
};

export const VehicleLookup = ({
  error,
  onClear,
  onSelect,
  selectedLabel,
}: {
  error?: string;
  onClear: () => void;
  onSelect: (option: VehicleOption) => void;
  selectedLabel?: string;
}) => {
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<VehicleOption[]>([]);
  const [status, setStatus] = useState<VehicleSearchStatus>("idle");

  useEffect(() => {
    if (query.trim().length < minVehicleSearchLength) {
      return;
    }

    const controller = new AbortController();

    const loadVehicleOptions = async () => {
      setStatus("loading");
      try {
        const nextOptions = await getNhtsaVehicleOptions(
          query,
          controller.signal
        );
        setOptions(nextOptions);
        setStatus("ready");
      } catch (error_: unknown) {
        if (error_ instanceof DOMException && error_.name === "AbortError") {
          return;
        }
        setOptions([]);
        setStatus("error");
      }
    };

    const timeoutId = window.setTimeout(() => {
      void loadVehicleOptions();
    }, 350);

    return () => {
      controller.abort();
      window.clearTimeout(timeoutId);
    };
  }, [query]);

  const updateQuery = (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;
    setQuery(value);
    onClear();

    if (value.trim().length < minVehicleSearchLength) {
      setOptions([]);
      setStatus("idle");
    }
  };

  const selectOption = (option: VehicleOption) => {
    setQuery(option.label);
    setOptions([]);
    setStatus("idle");
    onSelect(option);
  };

  return (
    <div className="sm:col-span-2">
      <Label className="text-white/72" htmlFor="vehicle-search">
        Vehicle
      </Label>
      <div className="relative mt-2">
        <Car
          aria-hidden="true"
          className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/35"
        />
        <Input
          aria-autocomplete="list"
          aria-controls="vehicle-options"
          aria-expanded={options.length > 0}
          aria-invalid={error ? true : undefined}
          autoComplete="off"
          className={cn(
            "h-11 rounded-2xl border-white/10 bg-white/[0.06] pl-10 text-white placeholder:text-white/30",
            error && "border-red-300/60"
          )}
          id="vehicle-search"
          onChange={updateQuery}
          placeholder="Type year, make, and model"
          value={query}
        />
      </div>
      {status === "loading" ? (
        <p className="mt-2 text-xs text-white/45">
          Checking vehicle matches...
        </p>
      ) : null}
      {status === "ready" && options.length > 0 ? (
        <div
          className="mt-2 overflow-hidden rounded-2xl border border-white/10 bg-slate-900 shadow-xl"
          id="vehicle-options"
        >
          {options.map((option) => (
            <button
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm text-white transition-colors hover:bg-lime-300/10"
              key={option.id}
              onClick={() => selectOption(option)}
              type="button"
            >
              <span>{option.label}</span>
              <Check aria-hidden="true" className="size-4 text-lime-300" />
            </button>
          ))}
        </div>
      ) : null}
      {status === "ready" &&
      query.trim().length >= minVehicleSearchLength &&
      options.length === 0 ? (
        <p className="mt-2 text-xs text-white/45">
          No matching vehicle found yet. Try the year and make first, then pick
          the closest model.
        </p>
      ) : null}
      {status === "error" ? (
        <p className="mt-2 text-xs font-medium text-red-200">
          Vehicle lookup is unavailable. Try again in a moment.
        </p>
      ) : null}
      {selectedLabel ? (
        <p className="mt-2 text-xs text-lime-100">Selected: {selectedLabel}</p>
      ) : null}
      <FieldError>{error}</FieldError>
    </div>
  );
};
