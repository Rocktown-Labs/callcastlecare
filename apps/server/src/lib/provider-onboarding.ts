import {
  evaluateProviderReadiness,
  normalizeProviderLane,
} from "@callcastlecare/api";
import type {
  ProviderReadinessResult,
  ProviderWorkerPath,
} from "@callcastlecare/api";
import type { workers } from "@callcastlecare/db/schema/index";

export type WorkerRow = typeof workers.$inferSelect;

export const providerDocumentKinds = [
  "resume",
  "equipment_photo",
  "hose_test_video",
] as const;

export type ProviderDocumentKind = (typeof providerDocumentKinds)[number];

const MB = 1024 * 1024;

const documentRules: Record<
  ProviderDocumentKind,
  { contentTypes: readonly string[]; maxBytes: number }
> = {
  equipment_photo: {
    contentTypes: ["image/jpeg", "image/png", "image/webp", "image/heic"],
    maxBytes: 25 * MB,
  },
  hose_test_video: {
    contentTypes: ["video/mp4", "video/quicktime", "video/webm"],
    maxBytes: 25 * MB,
  },
  resume: {
    contentTypes: [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
    maxBytes: 10 * MB,
  },
};

const resumeExtensionTypes: Record<string, string> = {
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pdf: "application/pdf",
};

export const MAX_EQUIPMENT_PHOTOS = 6;

export interface ProviderDocument {
  contentType: string;
  id: string;
  kind: ProviderDocumentKind;
  name: string;
  size: number;
  storagePath: string;
  uploadedAt: string;
}

export interface ProviderDocuments {
  equipmentPhotos: ProviderDocument[];
  hoseTestVideo: ProviderDocument | null;
  resume: ProviderDocument | null;
}

/** Browsers send an empty or generic type for .doc/.docx on some platforms. */
const resolveContentType = (kind: ProviderDocumentKind, file: File) => {
  if (file.type && file.type !== "application/octet-stream") {
    return file.type;
  }
  if (kind !== "resume") {
    return file.type;
  }
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return resumeExtensionTypes[extension] ?? file.type;
};

export const validateProviderDocument = (
  kind: ProviderDocumentKind,
  file: File
): { contentType: string } | { error: string; status: 413 | 415 } => {
  const rule = documentRules[kind];
  const contentType = resolveContentType(kind, file);
  if (!rule.contentTypes.includes(contentType)) {
    return {
      error:
        kind === "resume"
          ? "Resume must be a PDF, DOC, or DOCX file"
          : "That file type is not supported",
      status: 415,
    };
  }
  if (file.size > rule.maxBytes) {
    return {
      error: `File is larger than ${rule.maxBytes / MB} MB`,
      status: 413,
    };
  }
  return { contentType };
};

const safeFileName = (name: string) =>
  name
    .normalize("NFKD")
    .replaceAll(/[^\w.-]+/gu, "-")
    .replaceAll(/-+/gu, "-")
    .slice(-80) || "file";

export const PROVIDER_DOCS_PREFIX = "callcastlecare-media/provider-docs/";

export const storeProviderDocument = async (input: {
  bucket: R2Bucket;
  file: File;
  kind: ProviderDocumentKind;
  userId: string;
}): Promise<ProviderDocument> => {
  const validation = validateProviderDocument(input.kind, input.file);
  if ("error" in validation) {
    throw new Error(validation.error);
  }
  const id = crypto.randomUUID();
  const storagePath = `${PROVIDER_DOCS_PREFIX}${input.userId}/${input.kind}/${id}-${safeFileName(input.file.name)}`;
  await input.bucket.put(storagePath, await input.file.arrayBuffer(), {
    httpMetadata: { contentType: validation.contentType },
  });
  return {
    contentType: validation.contentType,
    id,
    kind: input.kind,
    name: input.file.name.slice(0, 200),
    size: input.file.size,
    storagePath,
    uploadedAt: new Date().toISOString(),
  };
};

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

const isProviderDocument = (value: unknown): value is ProviderDocument => {
  const record = asRecord(value);
  return (
    typeof record.id === "string" &&
    typeof record.name === "string" &&
    typeof record.contentType === "string" &&
    typeof record.size === "number" &&
    providerDocumentKinds.includes(record.kind as ProviderDocumentKind) &&
    typeof record.storagePath === "string" &&
    record.storagePath.startsWith(PROVIDER_DOCS_PREFIX)
  );
};

export const getProviderDocuments = (
  applicationFormData: unknown
): ProviderDocuments => {
  const documents = asRecord(asRecord(applicationFormData).documents);
  const photos = Array.isArray(documents.equipmentPhotos)
    ? documents.equipmentPhotos.filter(isProviderDocument)
    : [];
  return {
    equipmentPhotos: photos,
    hoseTestVideo: isProviderDocument(documents.hoseTestVideo)
      ? documents.hoseTestVideo
      : null,
    resume: isProviderDocument(documents.resume) ? documents.resume : null,
  };
};

export const findProviderDocument = (
  applicationFormData: unknown,
  documentId: string
) => {
  const documents = getProviderDocuments(applicationFormData);
  return (
    [documents.resume, documents.hoseTestVideo, ...documents.equipmentPhotos]
      .filter((doc): doc is ProviderDocument => doc !== null)
      .find((doc) => doc.id === documentId) ?? null
  );
};

export const getWorkerPath = (worker: {
  applicationFormData: unknown;
}): ProviderWorkerPath | null => {
  const value = asRecord(worker.applicationFormData).workerPath;
  return value === "contractor_1099" || value === "w2_applicant" ? value : null;
};

export const isCrewApplicant = (worker: { applicationFormData: unknown }) =>
  getWorkerPath(worker) === "w2_applicant";

const toNumberRecord = (value: unknown) =>
  Object.fromEntries(
    Object.entries(asRecord(value)).filter(
      (entry): entry is [string, number] => typeof entry[1] === "number"
    )
  );

/** Recomputes readiness from stored data so old rows and new rules agree. */
export const getWorkerReadiness = (
  worker: WorkerRow
): ProviderReadinessResult | null => {
  const workerPath = getWorkerPath(worker);
  if (!workerPath) {
    return null;
  }
  const form = asRecord(worker.applicationFormData);
  const equipment = asRecord(worker.equipmentJson);
  const availability = Array.isArray(form.availability)
    ? form.availability
    : [];
  return evaluateProviderReadiness({
    availabilityWindowCount: availability.length,
    equipment: asRecord(equipment.ownership) as Record<
      string,
      "can_buy" | "need_provided" | "own"
    >,
    experienceYears: toNumberRecord(form.experienceYears),
    hasInsurance: form.insuranceConfirmed === true,
    hasVehicle: Boolean(form.vehicle),
    lanes: worker.servicesOffered,
    pressureWashing: asRecord(equipment.pressureWashing),
    resumeUploaded: getProviderDocuments(form).resume !== null,
    workerPath,
  });
};

const toDocumentSummary = (doc: ProviderDocument | null) =>
  doc
    ? {
        contentType: doc.contentType,
        id: doc.id,
        name: doc.name,
        size: doc.size,
        uploadedAt: doc.uploadedAt,
      }
    : null;

/** Shape returned to the holding portal and the admin staff screens. */
export const buildProviderProfileSummary = (worker: WorkerRow) => {
  const form = asRecord(worker.applicationFormData);
  const equipment = asRecord(worker.equipmentJson);
  const documents = getProviderDocuments(form);
  const readiness = getWorkerReadiness(worker);
  const lanes = [
    ...new Set(
      worker.servicesOffered
        .map(normalizeProviderLane)
        .filter((lane) => lane !== null)
    ),
  ];
  return {
    address: {
      city: typeof form.city === "string" ? form.city : null,
      state: typeof form.state === "string" ? form.state : null,
      streetAddress:
        typeof form.streetAddress === "string" ? form.streetAddress : null,
      zip: typeof form.zip === "string" ? form.zip : null,
    },
    availability: Array.isArray(form.availability) ? form.availability : [],
    crew: form.crew ?? null,
    documents: {
      equipmentPhotos: documents.equipmentPhotos.map(toDocumentSummary),
      hoseTestVideo: toDocumentSummary(documents.hoseTestVideo),
      resume: toDocumentSummary(documents.resume),
    },
    equipment: {
      details: asRecord(equipment.details),
      ownership: asRecord(equipment.ownership),
      pressureWashing: asRecord(equipment.pressureWashing),
    },
    equipmentWarnings: readiness?.equipmentWarnings ?? [],
    experienceYears: toNumberRecord(form.experienceYears),
    lanes,
    providedKitItems: readiness?.providedKitItems ?? [],
    readiness,
    serviceArea: asRecord(form.serviceArea),
    submittedAt: typeof form.submittedAt === "string" ? form.submittedAt : null,
    vehicle: form.vehicle ?? null,
    workerPath: getWorkerPath(worker),
  };
};

export type ProviderProfileSummary = ReturnType<
  typeof buildProviderProfileSummary
>;
