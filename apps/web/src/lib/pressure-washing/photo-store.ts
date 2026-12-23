/**
 * In-memory photo previews for the pressure washing prototype.
 *
 * Files never leave the browser. Object URLs live for the page session, so they
 * survive client-side navigation from the Hero to /book, but not a reload.
 *
 * PRODUCTION BLOCKER: real photo upload to R2 (signed upload URL, size and type
 * checks, link to the quote request) is not built. See docs/pressure-washing-prototype.md.
 */
import { useSyncExternalStore } from "react";

interface StoredPhoto {
  file: File;
  url: string;
}

const photos = new Map<string, StoredPhoto>();
const listeners = new Set<() => void>();
let version = 0;

const emit = () => {
  version += 1;
  for (const listener of listeners) {
    listener();
  }
};

const createObjectUrl = (file: File) =>
  typeof URL.createObjectURL === "function" ? URL.createObjectURL(file) : "";

export const addPressureWashingPhoto = (file: File) => {
  const id =
    globalThis.crypto?.randomUUID?.() ??
    `photo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  photos.set(id, { file, url: createObjectUrl(file) });
  emit();
  return { id, name: file.name };
};

export const removePressureWashingPhoto = (id: string) => {
  const photo = photos.get(id);
  if (photo?.url && typeof URL.revokeObjectURL === "function") {
    URL.revokeObjectURL(photo.url);
  }
  photos.delete(id);
  emit();
};

/** Only ever returns a same-page `blob:` object URL, never file-derived text. */
export const getPressureWashingPhotoUrl = (id: string) => {
  const url = photos.get(id)?.url;
  return url?.startsWith("blob:") ? url : null;
};

export const countAvailablePressureWashingPhotos = (
  draftPhotos: readonly { id: string }[]
) => draftPhotos.filter(({ id }) => photos.has(id)).length;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Re-render when previews are added or removed. */
export const usePressureWashingPhotoStoreVersion = () =>
  useSyncExternalStore(
    subscribe,
    () => version,
    () => 0
  );
