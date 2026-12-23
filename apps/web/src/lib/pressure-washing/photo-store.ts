/**
 * In-memory photo previews for the pressure washing prototype.
 *
 * Files never leave the browser. The `File` objects live in memory for the page
 * session, do not survive a reload, and are dropped when the booking is
 * cleared. Previews draw the `File` straight onto a canvas, so no object URL
 * string is ever created or put into an HTML attribute.
 *
 * PRODUCTION BLOCKER: real photo upload to R2 (signed upload URL, size and type
 * checks, link to the quote request) is not built. See docs/pressure-washing-prototype.md.
 */
import { useSyncExternalStore } from "react";

const photos = new Map<string, File>();
const listeners = new Set<() => void>();
let version = 0;

const emit = () => {
  version += 1;
  for (const listener of listeners) {
    listener();
  }
};

export const addPressureWashingPhoto = (file: File) => {
  const id =
    globalThis.crypto?.randomUUID?.() ??
    `photo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  photos.set(id, file);
  emit();
  return { id, name: file.name };
};

export const removePressureWashingPhoto = (id: string) => {
  photos.delete(id);
  emit();
};

/** Drop every preview, for example when the customer clears the booking. */
export const clearPressureWashingPhotos = () => {
  if (photos.size === 0) {
    return;
  }
  photos.clear();
  emit();
};

export const getPressureWashingPhotoFile = (id: string) =>
  photos.get(id) ?? null;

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
