import { Button } from "@callcastlecare/ui/components/button";
import { cn } from "@callcastlecare/ui/lib/utils";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  HardHat,
  LoaderCircle,
  MailCheck,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import type { RadarAddressSuggestion } from "@/components/home/use-radar-address-autocomplete";
import { validateAddress } from "@/components/home/use-radar-address-autocomplete";
import { authClient } from "@/lib/auth-client";
import { getServerUrl } from "@/lib/server-url";

import {
  clearDraft,
  getDraftReadiness,
  getSteps,
  initialDraft,
  loadDraft,
  saveDraft,
  toApplicationFormData,
  toApplicationPayload,
  validateStep,
} from "./onboarding/draft";
import type {
  ApplicationDraft,
  ApplicationFiles,
  ApplicationSecrets,
  StepErrors,
  StepId,
} from "./onboarding/draft";
import {
  AccountStep,
  CrewResumeStep,
  CrewReviewStep,
  EquipmentStep,
  ReadinessStep,
  ServicesStep,
  TrackStep,
  VehicleProofStep,
} from "./onboarding/steps";
import type { StepProps } from "./onboarding/steps";
import {
  getParsedAddressParts,
  parseAddressString,
} from "./onboarding/wizard-fields";

const stepTitles: Record<StepId, { description: string; title: string }> = {
  account: {
    description: "Your sign-in, contact details, and home base.",
    title: "Account and contact",
  },
  equipment: {
    description:
      "Only the lanes you picked. Live checks flag setups that will slow you down.",
    title: "Pro equipment",
  },
  readiness: {
    description:
      "Your readiness score, provided-kit list, and the standards every Pro agrees to.",
    title: "Readiness and $50 screening",
  },
  resume: {
    description: "Required for the Field Crew holding portal.",
    title: "Resume and crew profile",
  },
  review: {
    description: "Check your details and join the holding pool. Free.",
    title: "Review and join the holding pool",
  },
  services: {
    description: "What you want to run, where, and when.",
    title: "Services and availability",
  },
  track: {
    description:
      "Two ways to work with CastleCare. Pick the one that fits today.",
    title: "Choose your track",
  },
  vehicle: {
    description: "Your vehicle, insurance, screening consent, and gear proof.",
    title: "Vehicle and proof",
  },
};

const emptyFiles: ApplicationFiles = {
  equipmentPhotos: [],
  hoseTestVideo: null,
  resume: null,
};

interface ApplyResponse {
  checkoutUrl: string | null;
  needsEmailVerification: boolean;
  redirectTo: string;
}

const readError = async (response: Response) => {
  const body = (await response.json().catch(() => null)) as {
    error?: unknown;
    message?: unknown;
  } | null;
  const message = body?.error ?? body?.message;
  if (typeof message === "string" && message) {
    return message;
  }
  // Validation failures return zod's flatten() shape: show the first issue.
  const flat = message as {
    fieldErrors?: Record<string, unknown>;
    formErrors?: unknown;
  } | null;
  const firstIssue = [
    ...(Array.isArray(flat?.formErrors) ? flat.formErrors : []),
    ...Object.values(flat?.fieldErrors ?? {}).flatMap((value) =>
      Array.isArray(value) ? value : []
    ),
  ].find((issue): issue is string => typeof issue === "string");
  return firstIssue ?? "We could not submit your application.";
};

// oxlint-disable-next-line complexity -- One orchestrator for both tracks; step bodies live in steps.tsx.
export default function EarnOnboarding() {
  const navigate = useNavigate();
  const { data: session, isPending: isSessionPending } =
    authClient.useSession();
  const signedIn = Boolean(session?.user);
  // Hold account validation until Better Auth settles the session so a signed-in
  // applicant is never asked for a password.
  const sessionPending = Boolean(isSessionPending) && !signedIn;
  const [draft, setDraft] = useState<ApplicationDraft>(initialDraft);
  const [hydrated, setHydrated] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [errors, setErrors] = useState<StepErrors>({});
  const [secrets, setSecrets] = useState<ApplicationSecrets>({
    confirmPassword: "",
    password: "",
  });
  const [files, setFiles] = useState<ApplicationFiles>(emptyFiles);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Blocks a second submit before the disabled state renders.
  const submitInFlight = useRef(false);

  useEffect(() => {
    // Drafts live in localStorage, which only exists after mount (SSR safe).
    // oxlint-disable-next-line react/react-compiler
    setDraft(loadDraft());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      saveDraft(draft);
    }
  }, [draft, hydrated]);

  const sessionEmail = session?.user?.email;
  useEffect(() => {
    if (sessionEmail) {
      // Sync the signed-in email from the auth session into the draft.
      // oxlint-disable-next-line react/react-compiler
      setDraft((current) =>
        current.email === sessionEmail
          ? current
          : { ...current, email: sessionEmail }
      );
    }
  }, [sessionEmail]);

  const steps = getSteps(draft.track);
  const activeStep =
    steps[Math.min(stepIndex, steps.length - 1)]?.id ?? "track";
  const isLastStep = stepIndex >= steps.length - 1;
  const isCrew = draft.track === "w2_applicant";
  const readiness = useMemo(
    () => getDraftReadiness(draft, { resume: files.resume }),
    [draft, files.resume]
  );

  const clearErrors = (keys: string[]) =>
    setErrors((current) =>
      Object.fromEntries(
        Object.entries(current).filter(
          ([key]) =>
            !keys.some(
              (cleared) => key === cleared || key.startsWith(`${cleared}.`)
            )
        )
      )
    );

  const update = (patch: Partial<ApplicationDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
    clearErrors(Object.keys(patch));
  };

  const patchSecrets = (patch: Partial<ApplicationSecrets>) => {
    setSecrets((current) => ({ ...current, ...patch }));
    clearErrors(Object.keys(patch));
  };

  const patchFiles = (patch: Partial<ApplicationFiles>) => {
    setFiles((current) => ({ ...current, ...patch }));
    clearErrors(Object.keys(patch));
  };

  const onAddressChange = (value: string) => {
    const parsed = parseAddressString(value);
    update({
      addressValidated: false,
      city: parsed.city || draft.city,
      fullAddress: value,
      state: parsed.state || draft.state,
      streetAddress: parsed.streetAddress || value,
      zip: parsed.zip || draft.zip,
    });
  };

  const onAddressSelect = async (suggestion: RadarAddressSuggestion) => {
    const validated = await validateAddress(suggestion.label).catch(() => null);
    const selected = validated ?? suggestion;
    const parts = getParsedAddressParts(selected);
    update({
      addressValidated: Boolean(validated),
      city: parts.city || draft.city,
      fullAddress: selected.label,
      state: parts.state || draft.state,
      streetAddress: parts.streetAddress || selected.label,
      zip: parts.zip || draft.zip,
    });
  };

  const goTo = (index: number) => {
    setStepIndex(index);
    setErrors({});
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const submit = async () => {
    if (submitInFlight.current) {
      return;
    }
    for (const [index, step] of steps.entries()) {
      const stepErrors = validateStep(step.id, draft, secrets, files, {
        signedIn,
      });
      if (Object.keys(stepErrors).length > 0) {
        setStepIndex(index);
        setErrors(stepErrors);
        toast.error("A few details still need attention.");
        return;
      }
    }

    submitInFlight.current = true;
    setIsSubmitting(true);
    try {
      const payload = toApplicationPayload(draft, secrets, { signedIn });
      const endpoint = isCrew
        ? "/api/v1/driver/apply-crew"
        : "/api/v1/driver/apply-pro";
      const response = await fetch(new URL(endpoint, getServerUrl()), {
        body: toApplicationFormData(payload, files),
        credentials: "include",
        method: "POST",
      });
      if (!response.ok) {
        toast.error(await readError(response));
        return;
      }
      const result = (await response.json()) as ApplyResponse;
      clearDraft();
      setSecrets({ confirmPassword: "", password: "" });
      if (result.checkoutUrl) {
        window.location.assign(result.checkoutUrl);
        return;
      }
      if (result.needsEmailVerification) {
        setVerifyEmail(payload.email);
        return;
      }
      await navigate({
        search: { checkout: undefined, plan: undefined },
        to: "/dashboard/provider",
      });
    } catch {
      toast.error(
        "Network error. Your progress is saved, try again in a moment."
      );
    } finally {
      submitInFlight.current = false;
      setIsSubmitting(false);
    }
  };

  const next = () => {
    if (sessionPending && activeStep === "account") {
      toast("Checking your sign-in status. One moment.");
      return;
    }
    const stepErrors = validateStep(activeStep, draft, secrets, files, {
      signedIn,
    });
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length > 0) {
      toast.error("Check the highlighted fields to continue.");
      return;
    }
    if (isLastStep) {
      void submit();
      return;
    }
    goTo(stepIndex + 1);
  };

  const stepProps: StepProps = {
    draft,
    errors,
    files,
    readiness,
    secrets,
    sessionPending,
    setFiles: patchFiles,
    setSecrets: patchSecrets,
    signedIn,
    update,
  };

  const title = stepTitles[activeStep];
  const submitLabel = isCrew
    ? "Create account and join holding pool"
    : "Create account and pay $50 screening";

  return (
    <section className="border-t border-white/5 bg-[#080c16] py-20" id="apply">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-sm font-bold uppercase tracking-wider text-lime-300">
            Apply in about 8 minutes
          </p>
          <h2 className="mt-3 text-3xl font-bold text-white sm:text-4xl">
            Start your CastleCare application
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-base leading-7 text-white/60">
            Both tracks create your account and a holding portal you can return
            to anytime. Your progress saves on this device as you go.
          </p>
        </div>

        {verifyEmail ? (
          <div
            className="mx-auto mt-10 max-w-xl rounded-[2rem] border border-lime-300/30 bg-slate-950/70 p-8 text-center"
            data-testid="verify-email-notice"
          >
            <MailCheck className="mx-auto size-10 text-lime-300" />
            <h3 className="mt-4 text-2xl font-bold text-white">
              Check your inbox
            </h3>
            <p className="mt-3 text-sm leading-6 text-white/65">
              We sent a verification link to{" "}
              <span className="font-semibold text-white">{verifyEmail}</span>.
              Open it to sign in and see your CastleCare Crew Holding Portal.
            </p>
          </div>
        ) : (
          <div className="mt-10 rounded-[2rem] border border-white/10 bg-slate-950/70 p-4 shadow-2xl shadow-black/25 sm:p-6">
            <ol
              aria-label="Application progress"
              className="flex gap-2 overflow-x-auto rounded-3xl border border-white/10 bg-[#080c16] p-2"
            >
              {steps.map((step, index) => {
                const isActive = index === stepIndex;
                const isComplete = index < stepIndex;
                return (
                  <li className="min-w-[5.5rem] flex-1" key={step.id}>
                    <button
                      aria-current={isActive ? "step" : undefined}
                      className={cn(
                        "flex min-h-14 w-full flex-col items-center justify-center rounded-2xl px-2 text-xs font-bold text-white/40 transition-colors",
                        isActive && "bg-lime-300 text-slate-950",
                        isComplete && "text-lime-200 hover:bg-white/10"
                      )}
                      disabled={index > stepIndex}
                      onClick={() => goTo(index)}
                      type="button"
                    >
                      {isComplete ? (
                        <Check aria-hidden="true" className="mb-1 size-4" />
                      ) : (
                        <span className="mb-1 text-[0.7rem]">{index + 1}</span>
                      )}
                      {step.label}
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="mt-6 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3
                  className="text-2xl font-bold text-white outline-none"
                  ref={headingRef}
                  tabIndex={-1}
                >
                  {title.title}
                </h3>
                <p className="mt-1 text-sm text-white/55">
                  {title.description}
                </p>
              </div>
              {draft.track && activeStep !== "track" ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 text-xs font-bold text-white/75">
                  {isCrew ? (
                    <HardHat className="size-3.5 text-lime-300" />
                  ) : (
                    <ShieldCheck className="size-3.5 text-lime-300" />
                  )}
                  {isCrew ? "CastleCare Field Crew" : "Independent Pro Partner"}
                </span>
              ) : null}
            </div>

            <div className="mt-6">
              {activeStep === "track" ? <TrackStep {...stepProps} /> : null}
              {activeStep === "account" ? (
                <AccountStep
                  {...stepProps}
                  onAddressChange={onAddressChange}
                  onAddressSelect={(suggestion) => {
                    void onAddressSelect(suggestion);
                  }}
                />
              ) : null}
              {activeStep === "services" ? (
                <ServicesStep {...stepProps} />
              ) : null}
              {activeStep === "equipment" ? (
                <EquipmentStep {...stepProps} />
              ) : null}
              {activeStep === "vehicle" ? (
                <VehicleProofStep {...stepProps} />
              ) : null}
              {activeStep === "readiness" ? (
                <ReadinessStep {...stepProps} />
              ) : null}
              {activeStep === "resume" ? (
                <CrewResumeStep {...stepProps} />
              ) : null}
              {activeStep === "review" ? (
                <CrewReviewStep {...stepProps} />
              ) : null}
            </div>

            <div className="mt-8 flex flex-col-reverse gap-3 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <Button
                className="h-12 rounded-full border-white/15 bg-transparent px-6 text-white hover:bg-white/10"
                disabled={stepIndex === 0 || isSubmitting}
                onClick={() => goTo(stepIndex - 1)}
                type="button"
                variant="outline"
              >
                <ArrowLeft className="size-4" />
                Back
              </Button>
              <Button
                className="h-12 rounded-full bg-lime-300 px-7 font-bold text-slate-950 hover:bg-lime-200"
                data-testid="wizard-next"
                disabled={isSubmitting}
                onClick={next}
                type="button"
              >
                {isSubmitting ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : null}
                {!isSubmitting && isLastStep ? (
                  <BadgeCheck className="size-4" />
                ) : null}
                {isLastStep ? submitLabel : "Continue"}
                {isLastStep ? null : <ArrowRight className="size-4" />}
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
