/**
 * Local previews and uploaded metadata for pressure washing intake photos.
 *
 * `File` objects live in memory for the page session so previews can draw them
 * onto a canvas without object URLs. Uploaded R2 metadata is copied onto the
 * draft photo entry so it survives reloads and can be attached to quote and
 * checkout requests.
 */
import { useSyncExternalStore } from "react";

import { getServerUrl } from "@/lib/server-url";

import { MAX_PRESSURE_WASHING_PHOTOS } from "./draft";

/** Matches the server booking upload limit so failures are caught before upload. */
export const MAX_PRESSURE_WASHING_PHOTO_BYTES = 15 * 1024 * 1024;

export interface PressureWashingPhotoUpload {
  mediaAssetId: number;
  storagePath: string;
}

interface DraftPhotoLike {
  id: string;
  mediaAssetId?: number | null;
  storagePath?: string | null;
}

const photos = new Map<string, File>();
const uploads = new Map<string, PressureWashingPhotoUpload>();
const listeners = new Set<() => void>();
let version = 0;

const emit = () => {
  version += 1;
  for (const listener of listeners) {
    listener();
  }
};

export const addPressureWashingPhoto = (file: File) => {
  // Reject oversized/non-image files before they are retained in memory.
  if (file.type !== "" && !file.type.startsWith("image/")) {
    return null;
  }
  if (
    file.size > MAX_PRESSURE_WASHING_PHOTO_BYTES ||
    photos.size >= MAX_PRESSURE_WASHING_PHOTOS
  ) {
    return null;
  }
  const id =
    globalThis.crypto?.randomUUID?.() ??
    `photo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  photos.set(id, file);
  emit();
  return { id, name: file.name };
};

export const removePressureWashingPhoto = (id: string) => {
  photos.delete(id);
  uploads.delete(id);
  emit();
};

/** Drop every preview and uploaded marker, for example when clearing the booking. */
export const clearPressureWashingPhotos = () => {
  if (photos.size === 0 && uploads.size === 0) {
    return;
  }
  photos.clear();
  uploads.clear();
  emit();
};

export const getPressureWashingPhotoFile = (id: string) =>
  photos.get(id) ?? null;

export const getPressureWashingPhotoUpload = (id: string) =>
  uploads.get(id) ?? null;

/**
 * Upload one intake photo through the server booking upload endpoint. The
 * server validates MIME type and size and stores the object in R2.
 */
export const uploadPressureWashingPhoto = async ({
  file,
  id,
  quoteAccessToken,
  trackingId,
}: {
  file: File;
  id: string;
  quoteAccessToken?: string;
  trackingId: string;
}): Promise<PressureWashingPhotoUpload> => {
  const formData = new FormData();
  formData.append("file", file);
  if (trackingId) {
    formData.append("trackingId", trackingId);
  }
  if (quoteAccessToken) {
    formData.append("quoteAccessToken", quoteAccessToken);
  }
  const response = await fetch(
    new URL("/api/v1/media/booking-upload", getServerUrl()),
    {
      body: formData,
      credentials: "include",
      method: "POST",
    }
  );
  const payload = (await response.json().catch(() => null)) as {
    error?: string;
    mediaAssetId?: number;
    storagePath?: string;
  } | null;
  if (
    !response.ok ||
    typeof payload?.mediaAssetId !== "number" ||
    typeof payload.storagePath !== "string"
  ) {
    throw new Error(payload?.error ?? "Photo upload failed");
  }
  const upload = {
    mediaAssetId: payload.mediaAssetId,
    storagePath: payload.storagePath,
  };
  uploads.set(id, upload);
  emit();
  return upload;
};

/** Draft photos that can still be previewed or have already been uploaded. */
export const filterAvailablePressureWashingPhotos = <T extends DraftPhotoLike>(
  draftPhotos: readonly T[]
) =>
  draftPhotos.filter(
    ({ id, mediaAssetId, storagePath }) =>
      photos.has(id) ||
      uploads.has(id) ||
      (typeof mediaAssetId === "number" && Boolean(storagePath))
  );

export const countAvailablePressureWashingPhotos = (
  draftPhotos: readonly DraftPhotoLike[]
) => filterAvailablePressureWashingPhotos(draftPhotos).length;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Re-render when previews or uploads change. */
export const usePressureWashingPhotoStoreVersion = () =>
  useSyncExternalStore(
    subscribe,
    () => version,
    () => 0
  );
