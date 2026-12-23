import { useEffect, useRef, useState } from "react";

/** Device pixels per CSS pixel are capped so large phone screens stay cheap. */
const MAX_PIXEL_RATIO = 2;
const FALLBACK_SIZE = 160;

/**
 * Center-crop "cover" math: the largest source square-ish region that matches
 * the target aspect, centered in the source image.
 */
export const getCoverCrop = (
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number
) => {
  const scale = Math.max(
    targetWidth / sourceWidth,
    targetHeight / sourceHeight
  );
  const width = targetWidth / scale;
  const height = targetHeight / scale;
  return {
    height,
    width,
    x: (sourceWidth - width) / 2,
    y: (sourceHeight - height) / 2,
  };
};

type ThumbnailState = "loading" | "ready" | "unsupported";

/**
 * Draws an in-memory `File` onto a canvas. No object URL is created, so no
 * file-derived string ever reaches an HTML attribute.
 */
export const PhotoThumbnail = ({
  file,
  label,
}: {
  file: File;
  label: string;
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [state, setState] = useState<ThumbnailState>("loading");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof globalThis.createImageBitmap !== "function") {
      setState("unsupported");
      return;
    }
    const context = canvas.getContext("2d");
    if (!context) {
      setState("unsupported");
      return;
    }

    let cancelled = false;
    let bitmap: ImageBitmap | null = null;
    setState("loading");

    const paint = (source: ImageBitmap) => {
      const ratio = Math.min(globalThis.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      const cssWidth = canvas.clientWidth || FALLBACK_SIZE;
      const cssHeight = canvas.clientHeight || FALLBACK_SIZE;
      canvas.width = Math.round(cssWidth * ratio);
      canvas.height = Math.round(cssHeight * ratio);
      const crop = getCoverCrop(
        source.width,
        source.height,
        canvas.width,
        canvas.height
      );
      context.drawImage(
        source,
        crop.x,
        crop.y,
        crop.width,
        crop.height,
        0,
        0,
        canvas.width,
        canvas.height
      );
    };

    const draw = async () => {
      try {
        bitmap = await createImageBitmap(file);
      } catch {
        if (!cancelled) {
          setState("unsupported");
        }
        return;
      }
      if (cancelled) {
        bitmap.close();
        return;
      }
      const loaded = bitmap;
      try {
        paint(loaded);
      } catch {
        setState("unsupported");
        return;
      } finally {
        // Free the full-size decoded frame once it is on the canvas.
        loaded.close();
        bitmap = null;
      }
      setState("ready");
    };

    void draw();

    return () => {
      cancelled = true;
      bitmap?.close();
    };
  }, [file]);

  return (
    <div className="relative aspect-square w-full">
      <canvas
        aria-hidden="true"
        className="absolute inset-0 size-full"
        data-state={state}
        data-testid="pressure-washing-photo-canvas"
        ref={canvasRef}
      />
      {state === "ready" ? (
        <span className="sr-only">{label}</span>
      ) : (
        <div className="absolute inset-0 flex items-center justify-center p-2 text-center text-[11px] text-slate-500">
          {state === "loading" ? "Loading preview" : label}
        </div>
      )}
    </div>
  );
};
