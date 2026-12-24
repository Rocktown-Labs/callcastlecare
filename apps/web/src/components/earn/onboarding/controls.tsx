import { Checkbox } from "@callcastlecare/ui/components/checkbox";
import { Input } from "@callcastlecare/ui/components/input";
import { Label } from "@callcastlecare/ui/components/label";
import { cn } from "@callcastlecare/ui/lib/utils";
import type { ReactNode } from "react";

import { FieldError } from "./wizard-fields";

export const inputClassName =
  "h-11 rounded-2xl border-white/10 bg-white/[0.06] text-white placeholder:text-white/30";

export const SectionCard = ({
  children,
  description,
  title,
}: {
  children: ReactNode;
  description?: string;
  title: string;
}) => (
  <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
    <h4 className="text-base font-bold text-white">{title}</h4>
    {description ? (
      <p className="mt-1 text-sm leading-6 text-white/55">{description}</p>
    ) : null}
    <div className="mt-4">{children}</div>
  </section>
);

export const ChoiceChip = ({
  checked,
  children,
  onClick,
}: {
  checked: boolean;
  children: ReactNode;
  onClick: () => void;
}) => (
  <button
    aria-pressed={checked}
    className={cn(
      "rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
      checked
        ? "border-lime-300 bg-lime-300 text-slate-950"
        : "border-white/12 bg-white/[0.04] text-white/75 hover:bg-white/10"
    )}
    onClick={onClick}
    type="button"
  >
    {children}
  </button>
);

export const CheckRow = ({
  checked,
  children,
  error,
  id,
  onChange,
}: {
  checked: boolean;
  children: ReactNode;
  error?: string;
  id: string;
  onChange: (checked: boolean) => void;
}) => (
  <div>
    <label
      className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-sm leading-6 text-white/75"
      htmlFor={id}
    >
      <Checkbox
        aria-invalid={error ? true : undefined}
        checked={checked}
        className="mt-1 rounded-md border-white/20 data-checked:border-lime-300 data-checked:bg-lime-300 data-checked:text-slate-950"
        id={id}
        onCheckedChange={(value) => onChange(value === true)}
      />
      <span>{children}</span>
    </label>
    <FieldError>{error}</FieldError>
  </div>
);

export const TextField = ({
  error,
  id,
  label,
  onChange,
  suffix,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "onChange"> & {
  error?: string;
  id: string;
  label: string;
  onChange: (value: string) => void;
  suffix?: string;
}) => (
  <div>
    <Label className="text-white/72" htmlFor={id}>
      {label}
    </Label>
    <div className="relative mt-2">
      <Input
        {...props}
        aria-invalid={error ? true : undefined}
        className={cn(
          inputClassName,
          suffix && "pr-14",
          error && "border-red-300/60"
        )}
        id={id}
        onChange={(event) => onChange(event.target.value)}
      />
      {suffix ? (
        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-white/40">
          {suffix}
        </span>
      ) : null}
    </div>
    <FieldError>{error}</FieldError>
  </div>
);

export const SelectField = ({
  error,
  id,
  label,
  onChange,
  options,
  value,
}: {
  error?: string;
  id: string;
  label: string;
  onChange: (value: string) => void;
  options: readonly { id: string; label: string }[];
  value: string;
}) => (
  <div>
    <Label className="text-white/72" htmlFor={id}>
      {label}
    </Label>
    <select
      aria-invalid={error ? true : undefined}
      className={cn(
        inputClassName,
        "mt-2 w-full border px-3 text-sm [color-scheme:dark]",
        error && "border-red-300/60"
      )}
      id={id}
      onChange={(event) => onChange(event.target.value)}
      value={value}
    >
      <option value="">Select</option>
      {options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.label}
        </option>
      ))}
    </select>
    <FieldError>{error}</FieldError>
  </div>
);

export const SegmentedControl = <TValue extends string>({
  error,
  label,
  onChange,
  options,
  value,
}: {
  error?: string;
  label: string;
  onChange: (value: TValue) => void;
  options: readonly { id: TValue; label: string }[];
  value: TValue | undefined;
}) => (
  <div>
    <div
      aria-label={label}
      className={cn(
        "inline-flex rounded-full border border-white/10 bg-white/[0.04] p-1",
        error && "border-red-300/60"
      )}
      role="radiogroup"
    >
      {options.map((option) => (
        <button
          aria-checked={value === option.id}
          className={cn(
            "rounded-full px-3 py-1.5 text-xs font-bold transition-colors",
            value === option.id
              ? "bg-lime-300 text-slate-950"
              : "text-white/65 hover:text-white"
          )}
          key={option.id}
          onClick={() => onChange(option.id)}
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Segmented pill buttons inside a radiogroup.
          role="radio"
          type="button"
        >
          {option.label}
        </button>
      ))}
    </div>
    <FieldError>{error}</FieldError>
  </div>
);
