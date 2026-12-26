import {
  equipmentOwnershipLabels,
  normalizeProviderLane,
  providerEquipmentCatalog,
  providerLaneLabels,
  providerReadinessLabels,
} from "@callcastlecare/api";
import type {
  EquipmentOwnership,
  ProviderReadinessResult,
  ProviderWorkerPath,
} from "@callcastlecare/api";
import { cn } from "@callcastlecare/ui/lib/utils";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileText,
  HardHat,
  HelpCircle,
  ImagePlus,
  Lock,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  Upload,
} from "lucide-react";
import type { ReactNode } from "react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import {
  availabilityDays,
  availabilityWindows,
} from "@/components/earn/onboarding/draft";
import { getServerUrl } from "@/lib/server-url";

const providerSearchSchema = z.object({
  checkout: z.string().optional(),
  plan: z.string().optional(),
});

interface DocumentSummary {
  contentType: string;
  id: string;
  name: string;
  size: number;
  uploadedAt: string;
}

export interface ProviderPortal {
  connect: {
    accountId: string | null;
    payoutsEnabled: boolean;
    status: string;
    unlocked: boolean;
  } | null;
  profile: {
    address: {
      city: string | null;
      state: string | null;
      streetAddress: string | null;
      zip: string | null;
    };
    availability: { day: string; window: string }[];
    documents: {
      equipmentPhotos: DocumentSummary[];
      hoseTestVideo: DocumentSummary | null;
      resume: DocumentSummary | null;
    };
    equipment: { ownership: Record<string, unknown> };
    equipmentWarnings: string[];
    experienceYears: Record<string, number>;
    lanes: string[];
    providedKitItems: string[];
    readiness: ProviderReadinessResult | null;
    serviceArea: Record<string, unknown>;
    submittedAt: string | null;
    /** Null for legacy rows created before the two tracks; treated as 1099. */
    workerPath: ProviderWorkerPath | null;
  };
  screening: {
    feeCents: number;
    paidAt: string | null;
    status: "paid" | "unpaid";
  } | null;
  worker: {
    email: string;
    firstName: string;
    id: number;
    isActive: boolean;
    lastName: string;
    onboardingStatus: string;
    phone: string | null;
    serviceRadiusMiles: number | null;
  } | null;
}

const apiUrl = (path: string) => new URL(path, getServerUrl());

const documentUrl = (doc: DocumentSummary, download = false) => {
  const url = apiUrl(`/api/v1/driver/documents/${encodeURIComponent(doc.id)}`);
  if (download) {
    url.searchParams.set("download", "1");
  }
  return url.toString();
};

const readError = async (response: Response, fallback: string) => {
  const body = (await response.json().catch(() => null)) as {
    error?: string;
  } | null;
  return body?.error ?? fallback;
};

const usePortal = () => {
  const [portal, setPortal] = useState<ProviderPortal | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading"
  );

  const reload = useCallback(async () => {
    try {
      const response = await fetch(apiUrl("/api/v1/driver/portal"), {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("portal");
      }
      setPortal((await response.json()) as ProviderPortal);
      setStatus("ready");
    } catch {
      // Keep an already-loaded portal on screen; a failed refresh must not wipe it.
      setStatus((current) => (current === "ready" ? "ready" : "error"));
    }
  }, []);

  useEffect(() => {
    // Initial portal fetch on mount.
    // oxlint-disable-next-line react/react-compiler
    void reload();
  }, [reload]);

  return { portal, reload, status };
};

const uploadDocument = async (
  kind: "resume" | "equipment_photo" | "hose_test_video",
  file: File
) => {
  const form = new FormData();
  form.set("kind", kind);
  form.set("file", file);
  const response = await fetch(apiUrl("/api/v1/driver/documents"), {
    body: form,
    credentials: "include",
    method: "POST",
  });
  if (!response.ok) {
    throw new Error(await readError(response, "Upload failed."));
  }
};

const Card = ({
  children,
  className,
  testId,
}: {
  children: ReactNode;
  className?: string;
  testId?: string;
}) => (
  <section
    className={cn(
      "rounded-3xl border border-slate-200 bg-white p-6 shadow-sm",
      className
    )}
    data-testid={testId}
  >
    {children}
  </section>
);

const CardTitle = ({
  children,
  icon: Icon,
}: {
  children: ReactNode;
  icon: typeof ShieldCheck;
}) => (
  <h2 className="flex items-center gap-2 text-lg font-black text-slate-950">
    <Icon className="size-5 text-lime-700" />
    {children}
  </h2>
);

const readinessTone: Record<string, string> = {
  needs_training: "border-amber-300 bg-amber-50 text-amber-900",
  not_yet: "border-red-300 bg-red-50 text-red-900",
  ready_now: "border-emerald-300 bg-emerald-50 text-emerald-900",
  ready_with_provided_kit: "border-sky-300 bg-sky-50 text-sky-900",
};

const UploadButton = ({
  accept,
  busy,
  label,
  onFile,
}: {
  accept: string;
  busy: boolean;
  label: string;
  onFile: (file: File) => void;
}) => (
  <label
    className={cn(
      "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-4 text-sm font-bold text-slate-950 hover:bg-slate-50",
      busy && "pointer-events-none opacity-60"
    )}
  >
    <input
      accept={accept}
      className="sr-only"
      disabled={busy}
      onChange={(event) => {
        const [file] = event.currentTarget.files ?? [];
        if (file) {
          onFile(file);
        }
        event.currentTarget.value = "";
      }}
      type="file"
    />
    <Upload className="size-4" />
    {busy ? "Uploading..." : label}
  </label>
);

const formatAvailability = (
  availability: ProviderPortal["profile"]["availability"]
) => {
  const days = Object.fromEntries(
    availabilityDays.map((day) => [day.id, day.label])
  );
  const windows = Object.fromEntries(
    availabilityWindows.map((window) => [window.id, window.label])
  );
  return availability.map(
    (slot) =>
      `${days[slot.day] ?? slot.day} ${windows[slot.window] ?? slot.window}`
  );
};

const ProfileCard = ({ portal }: { portal: ProviderPortal }) => {
  const { profile, worker } = portal;
  const isCrew = profile.workerPath === "w2_applicant";
  const towns = Array.isArray(profile.serviceArea.towns)
    ? (profile.serviceArea.towns as string[])
    : [];
  const radius =
    typeof profile.serviceArea.radiusMiles === "number"
      ? profile.serviceArea.radiusMiles
      : worker?.serviceRadiusMiles;
  const address = [
    profile.address.streetAddress,
    profile.address.city,
    profile.address.state,
    profile.address.zip,
  ]
    .filter(Boolean)
    .join(", ");
  const lanes = profile.lanes.map((lane) => {
    const normalized = normalizeProviderLane(lane);
    const label = normalized ? providerLaneLabels[normalized] : lane;
    const years = profile.experienceYears[normalized ?? lane];
    return typeof years === "number" ? `${label} (${years} yrs)` : label;
  });

  return (
    <Card testId="portal-profile">
      <CardTitle icon={BriefcaseBusiness}>Your profile</CardTitle>
      <dl className="mt-4 grid gap-3 text-sm text-slate-700">
        <div className="flex gap-2">
          <Phone className="mt-0.5 size-4 shrink-0 text-lime-700" />
          <span>
            {worker?.email}
            {worker?.phone ? ` · ${worker.phone}` : ""}
            <span className="block text-xs text-slate-500">
              SMS route alerts turn on once texting goes live.
            </span>
          </span>
        </div>
        <div className="flex gap-2">
          <MapPin className="mt-0.5 size-4 shrink-0 text-lime-700" />
          <span>
            {address || "Address pending"}
            <span className="block text-xs text-slate-500">
              {isCrew ? "Preferred cities: " : "Covers: "}
              {towns.join(", ") || "Not set"}
              {isCrew || !radius ? "" : ` within ${radius} mi`}
            </span>
          </span>
        </div>
        <div className="flex gap-2">
          <BriefcaseBusiness className="mt-0.5 size-4 shrink-0 text-lime-700" />
          <span>{lanes.join(", ") || "Lanes pending"}</span>
        </div>
        <div className="flex gap-2">
          <CalendarDays className="mt-0.5 size-4 shrink-0 text-lime-700" />
          <span>
            {formatAvailability(profile.availability).join(", ") ||
              "Availability pending"}
          </span>
        </div>
      </dl>
    </Card>
  );
};

const ReadinessCard = ({ portal }: { portal: ProviderPortal }) => {
  const { readiness } = portal.profile;
  if (!readiness) {
    return null;
  }
  return (
    <Card testId="portal-readiness">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle icon={ShieldCheck}>Readiness</CardTitle>
        <span
          className={cn(
            "rounded-full border px-3 py-1 text-xs font-black",
            readinessTone[readiness.status]
          )}
        >
          {providerReadinessLabels[readiness.status]}
        </span>
      </div>
      <ul className="mt-4 space-y-2 text-sm leading-6 text-slate-700">
        {readiness.reasons.map((reason) => (
          <li className="flex gap-2" key={reason.text}>
            {reason.tone === "ok" ? (
              <CheckCircle2 className="mt-1 size-4 shrink-0 text-lime-700" />
            ) : (
              <AlertTriangle className="mt-1 size-4 shrink-0 text-amber-600" />
            )}
            {reason.text}
          </li>
        ))}
      </ul>
      {readiness.equipmentWarnings.length > 0 ? (
        <div className="mt-4 space-y-2 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          {readiness.equipmentWarnings.map((warning) => (
            <p className="flex gap-2 text-sm text-amber-900" key={warning}>
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              {warning}
            </p>
          ))}
        </div>
      ) : null}
    </Card>
  );
};

const EquipmentCard = ({ portal }: { portal: ProviderPortal }) => {
  const { profile } = portal;
  const isCrew = profile.workerPath === "w2_applicant";
  const lanes = profile.lanes
    .map(normalizeProviderLane)
    .filter((lane) => lane !== null);
  return (
    <Card testId="portal-equipment">
      <CardTitle icon={Package}>
        {isCrew ? "CastleCare provided kit" : "Equipment checklist"}
      </CardTitle>
      {isCrew ? (
        <p className="mt-2 text-sm text-slate-600">
          Field Crew members use company vans and gear. This is what we issue
          once your seat opens.
        </p>
      ) : null}
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {lanes.map((lane) => (
          <div
            className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
            key={lane}
          >
            <p className="font-black text-slate-950">
              {providerLaneLabels[lane]}
            </p>
            <ul className="mt-2 space-y-1.5 text-sm">
              {providerEquipmentCatalog[lane].map((item) => {
                const ownership = profile.equipment.ownership[item.id] as
                  | EquipmentOwnership
                  | undefined;
                const answered = ownership
                  ? equipmentOwnershipLabels[ownership]
                  : "Not answered";
                const crewLabel = item.required ? "Provided" : "Optional";
                const label = isCrew ? crewLabel : answered;
                const tone =
                  ownership === "own"
                    ? "bg-emerald-100 text-emerald-900"
                    : "bg-slate-200 text-slate-700";
                return (
                  <li
                    className="flex items-center justify-between gap-3"
                    key={item.id}
                  >
                    <span className="text-slate-700">{item.label}</span>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-xs font-bold",
                        (isCrew && item.required) ||
                          ownership === "need_provided"
                          ? "bg-sky-100 text-sky-900"
                          : tone
                      )}
                    >
                      {label}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      {!isCrew && profile.providedKitItems.length > 0 ? (
        <p className="mt-4 text-sm text-slate-600">
          <strong>Provided-kit list:</strong>{" "}
          {profile.providedKitItems.join(", ")}
        </p>
      ) : null}
    </Card>
  );
};

const startScreeningCheckout = async () => {
  const response = await fetch(apiUrl("/api/v1/checkout/provider/resume"), {
    body: JSON.stringify({ plan: "express_screening" }),
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });
  const payload = (await response.json().catch(() => ({}))) as {
    error?: string;
    url?: string;
  };
  if (!(response.ok && payload.url)) {
    throw new Error(payload.error ?? "Screening checkout is unavailable.");
  }
  window.location.assign(payload.url);
};

const startConnect = async () => {
  const response = await fetch(apiUrl("/api/v1/driver/connect/account-link"), {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });
  const payload = (await response.json().catch(() => ({}))) as {
    error?: string;
    url?: string;
  };
  if (!(response.ok && payload.url)) {
    throw new Error(payload.error ?? "Payout setup is unavailable.");
  }
  window.location.assign(payload.url);
};

const getConnectCopy = (connect: ProviderPortal["connect"]) => {
  if (!connect?.unlocked) {
    return "Unlocks after screening approval. CastleCare never asks for bank details here.";
  }
  return connect.payoutsEnabled
    ? "Payouts are on. Job earnings deposit automatically."
    : "You are approved. Link your bank through Stripe to get paid.";
};

// oxlint-disable-next-line complexity -- Three status cards with paid, unlocked, and upload states.
const ProPanel = ({
  portal,
  reload,
}: {
  portal: ProviderPortal;
  reload: () => Promise<void>;
}) => {
  const [busy, setBusy] = useState<string | null>(null);
  const { connect, profile, screening } = portal;
  const paid = screening?.status === "paid";
  const fee = `$${Math.round((screening?.feeCents ?? 5000) / 100)}`;
  const hasPressure = profile.lanes.some(
    (lane) => normalizeProviderLane(lane) === "pressure-washing"
  );

  const run = async (key: string, action: () => Promise<void>) => {
    setBusy(key);
    try {
      await action();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Try again.");
    } finally {
      setBusy(null);
    }
  };

  const upload = (kind: "equipment_photo" | "hose_test_video", file: File) =>
    run(kind, async () => {
      await uploadDocument(kind, file);
      toast.success("Saved for onboarding review.");
      await reload();
    });

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card
        className={cn(!paid && "border-lime-400 bg-lime-50")}
        testId="portal-screening"
      >
        <CardTitle icon={ShieldCheck}>
          {fee} Background and MVR screening
        </CardTitle>
        <p className="mt-3 flex items-center gap-2 text-sm font-black">
          {paid ? (
            <>
              <CheckCircle2 className="size-4 text-emerald-600" />
              Paid. Screening in review.
            </>
          ) : (
            <>
              <Clock className="size-4 text-amber-600" />
              Payment not completed
            </>
          )}
        </p>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          {paid
            ? "Our partner runs your background check and driving record. Most results land within 1 to 3 business days."
            : `Your profile is saved. Finish the one-time ${fee} screening so we can start your background and MVR check.`}
        </p>
        {paid ? null : (
          <button
            className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-slate-950 px-5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
            disabled={busy === "screening"}
            onClick={() => void run("screening", startScreeningCheckout)}
            type="button"
          >
            <CreditCard className="size-4" />
            {busy === "screening"
              ? "Opening Stripe..."
              : `Resume ${fee} Checkout`}
          </button>
        )}
      </Card>

      <Card testId="portal-proof">
        <CardTitle icon={ImagePlus}>Equipment proof</CardTitle>
        <ul className="mt-3 space-y-2 text-sm text-slate-700">
          <li className="flex items-center gap-2">
            {profile.documents.equipmentPhotos.length > 0 ? (
              <CheckCircle2 className="size-4 text-emerald-600" />
            ) : (
              <Clock className="size-4 text-amber-600" />
            )}
            Equipment photos ({profile.documents.equipmentPhotos.length} of 6)
          </li>
          {hasPressure ? (
            <li className="flex items-center gap-2">
              {profile.documents.hoseTestVideo ? (
                <CheckCircle2 className="size-4 text-emerald-600" />
              ) : (
                <Clock className="size-4 text-amber-600" />
              )}
              Pressure washer hose test video
            </li>
          ) : null}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <UploadButton
            accept="image/jpeg,image/png,image/webp,image/heic"
            busy={busy === "equipment_photo"}
            label="Add photo"
            onFile={(file) => void upload("equipment_photo", file)}
          />
          {hasPressure ? (
            <UploadButton
              accept="video/mp4,video/quicktime,video/webm"
              busy={busy === "hose_test_video"}
              label={
                profile.documents.hoseTestVideo ? "Replace video" : "Add video"
              }
              onFile={(file) => void upload("hose_test_video", file)}
            />
          ) : null}
        </div>
      </Card>

      <Card
        className={cn(!connect?.unlocked && "bg-slate-50")}
        testId="portal-connect"
      >
        <CardTitle icon={connect?.unlocked ? CreditCard : Lock}>
          Stripe Connect payouts
        </CardTitle>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          {getConnectCopy(connect)}
        </p>
        {connect?.unlocked && !connect.payoutsEnabled ? (
          <button
            className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-lime-300 px-5 text-sm font-bold text-slate-950 hover:bg-lime-200 disabled:opacity-60"
            disabled={busy === "connect"}
            onClick={() => void run("connect", startConnect)}
            type="button"
          >
            <CreditCard className="size-4" />
            {busy === "connect"
              ? "Opening Stripe..."
              : "Connect payout account"}
          </button>
        ) : null}
      </Card>
    </div>
  );
};

const CrewPanel = ({
  portal,
  reload,
}: {
  portal: ProviderPortal;
  reload: () => Promise<void>;
}) => {
  const [busy, setBusy] = useState(false);
  const { resume } = portal.profile.documents;

  const replace = async (file: File) => {
    setBusy(true);
    try {
      await uploadDocument("resume", file);
      toast.success("Resume updated.");
      await reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <Card className="border-sky-300 bg-sky-50" testId="crew-waitlist">
        <CardTitle icon={HardHat}>In Hiring Waitlist</CardTitle>
        <p className="mt-3 text-sm leading-6 text-slate-700">
          You are in the CastleCare Crew Holding Portal. We open new Field Crew
          seats as local route revenue supports them, then reach out in the
          order applications fit open routes. There is nothing to pay, and no
          dispatch access until you are hired.
        </p>
        <p className="mt-3 text-sm text-slate-600">
          Want to start earning sooner? You can also apply as an Independent Pro
          Partner from the{" "}
          <Link className="font-bold underline" hash="apply" to="/earn">
            earn page
          </Link>
          .
        </p>
      </Card>
      <Card testId="crew-resume">
        <CardTitle icon={FileText}>Uploaded resume</CardTitle>
        {resume ? (
          <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <p className="font-bold text-slate-950">{resume.name}</p>
            <p className="text-xs text-slate-500">
              {Math.max(1, Math.ceil(resume.size / 1024))} KB · uploaded{" "}
              {new Date(resume.uploadedAt).toLocaleDateString()}
            </p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-amber-800">
            No resume on file. Upload one to stay in the waitlist.
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          {resume ? (
            <>
              <a
                className="inline-flex h-10 items-center gap-2 rounded-full bg-slate-950 px-4 text-sm font-bold text-white hover:bg-slate-800"
                href={documentUrl(resume)}
                rel="noreferrer"
                target="_blank"
              >
                <FileText className="size-4" />
                View
              </a>
              <a
                className="inline-flex h-10 items-center gap-2 rounded-full border border-slate-300 px-4 text-sm font-bold text-slate-950 hover:bg-slate-50"
                href={documentUrl(resume, true)}
              >
                <Download className="size-4" />
                Download
              </a>
            </>
          ) : null}
          <UploadButton
            accept=".pdf,.doc,.docx"
            busy={busy}
            label={resume ? "Replace" : "Upload resume"}
            onFile={(file) => void replace(file)}
          />
        </div>
      </Card>
    </div>
  );
};

export const ProviderPortalView = ({
  portal,
  reload,
}: {
  portal: ProviderPortal;
  reload: () => Promise<void>;
}) => {
  const isCrew = portal.profile.workerPath === "w2_applicant";
  const name = [portal.worker?.firstName, portal.worker?.lastName]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <Card className="sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-black uppercase",
                isCrew
                  ? "bg-sky-100 text-sky-900"
                  : "bg-lime-300 text-slate-950"
              )}
              data-testid="portal-track-badge"
            >
              {isCrew ? (
                <HardHat className="size-3.5" />
              ) : (
                <BadgeCheck className="size-3.5" />
              )}
              {isCrew
                ? "CastleCare Field Crew · W-2 track"
                : "Independent Pro Partner · 1099"}
            </span>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
              {isCrew ? "Crew Holding Portal" : "Pro Holding Portal"}
            </h1>
            <p className="mt-2 max-w-2xl text-base leading-7 text-slate-600">
              {name ? `Welcome, ${portal.worker?.firstName}. ` : ""}
              {isCrew
                ? "Your application and resume are saved. We will reach out when a crew seat opens in your area."
                : "Your profile is saved. Finish screening, add your gear proof, and payouts unlock after approval."}
            </p>
          </div>
          <Link
            className="inline-flex h-11 items-center gap-2 rounded-full border border-slate-300 px-5 text-sm font-bold text-slate-950 hover:bg-slate-50"
            to="/dashboard/help"
          >
            <HelpCircle className="size-4 text-lime-700" />
            Onboarding support
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </Card>

      {isCrew ? (
        <CrewPanel portal={portal} reload={reload} />
      ) : (
        <ProPanel portal={portal} reload={reload} />
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <ProfileCard portal={portal} />
        <ReadinessCard portal={portal} />
      </div>
      <EquipmentCard portal={portal} />
    </div>
  );
};

const ProviderStatusRoute = () => {
  const { portal, reload, status } = usePortal();

  let content: ReactNode;
  if (status === "loading") {
    content = (
      <p className="mx-auto max-w-6xl text-sm text-slate-500">
        Loading your portal...
      </p>
    );
  } else if (status === "error" || !portal) {
    content = (
      <Card className="mx-auto max-w-xl text-center">
        <p className="font-bold">We could not load your portal.</p>
        <button
          className="mt-4 rounded-full bg-slate-950 px-5 py-2 text-sm font-bold text-white"
          onClick={() => void reload()}
          type="button"
        >
          Try again
        </button>
      </Card>
    );
  } else if (portal.worker) {
    content = <ProviderPortalView portal={portal} reload={reload} />;
  } else {
    content = (
      <Card className="mx-auto max-w-xl text-center">
        <h1 className="text-2xl font-black">No application yet</h1>
        <p className="mt-2 text-sm text-slate-600">
          Pick the Independent Pro or Field Crew track to get started.
        </p>
        <Link
          className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-lime-300 px-5 text-sm font-bold text-slate-950"
          hash="apply"
          to="/earn"
        >
          Start an application
          <ArrowRight className="size-4" />
        </Link>
      </Card>
    );
  }

  // The /_auth layout already renders the provider AppShell for this path.
  return <main className="px-4 py-6 text-slate-950 sm:py-10">{content}</main>;
};

export const Route = createFileRoute("/_auth/dashboard/provider")({
  component: ProviderStatusRoute,
  validateSearch: (search) => {
    const result = providerSearchSchema.safeParse(search);
    return {
      checkout: result.success ? result.data.checkout : undefined,
      plan: result.success ? result.data.plan : undefined,
    };
  },
});
