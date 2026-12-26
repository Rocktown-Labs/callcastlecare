import { useEffect, useRef, useState } from "react";

/** Device pixels per CSS pixel are capped so large phone screens stay cheap. */
const MAX_PIXEL_RATIO = 2;
const FALLBACK_SIZE = 160;
/** Keep the decoded bitmap near thumbnail size even on wide layouts. */
const MAX_DECODE_WIDTH = 512;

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

const getPixelRatio = () =>
  Math.min(globalThis.devicePixelRatio || 1, MAX_PIXEL_RATIO);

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
    let frame: number | null = null;
    let hasPainted = false;
    setState("loading");

    const paint = () => {
      if (!bitmap) {
        return;
      }
      const ratio = getPixelRatio();
      const cssWidth = canvas.clientWidth || FALLBACK_SIZE;
      const cssHeight = canvas.clientHeight || FALLBACK_SIZE;
      const width = Math.round(cssWidth * ratio);
      const height = Math.round(cssHeight * ratio);
      if (hasPainted && canvas.width === width && canvas.height === height) {
        return;
      }
      canvas.width = width;
      canvas.height = height;
      const crop = getCoverCrop(bitmap.width, bitmap.height, width, height);
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.drawImage(
        bitmap,
        crop.x,
        crop.y,
        crop.width,
        crop.height,
        0,
        0,
        width,
        height
      );
      hasPainted = true;
    };

    const schedulePaint = () => {
      if (frame !== null || cancelled) {
        return;
      }
      frame = requestAnimationFrame(() => {
        frame = null;
        if (cancelled) {
          return;
        }
        try {
          paint();
        } catch {
          setState("unsupported");
        }
      });
    };

    const decode = async () => {
      const ratio = getPixelRatio();
      const initialWidth = Math.min(
        Math.round((canvas.clientWidth || FALLBACK_SIZE) * ratio),
        MAX_DECODE_WIDTH
      );
      try {
        // Decode near thumbnail size so phone photos do not hold full-size frames.
        bitmap = await createImageBitmap(file, {
          resizeQuality: "high",
          resizeWidth: initialWidth,
        });
      } catch {
        try {
          bitmap = await createImageBitmap(file);
        } catch {
          if (!cancelled) {
            setState("unsupported");
          }
          return;
        }
      }
      if (cancelled) {
        bitmap.close();
        bitmap = null;
        return;
      }
      try {
        paint();
      } catch {
        bitmap.close();
        bitmap = null;
        setState("unsupported");
        return;
      }
      setState("ready");
    };

    void decode();

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(schedulePaint);
      observer.observe(canvas);
    }
    globalThis.addEventListener("resize", schedulePaint);

    return () => {
      cancelled = true;
      if (frame !== null) {
        cancelAnimationFrame(frame);
      }
      observer?.disconnect();
      globalThis.removeEventListener("resize", schedulePaint);
      // Close the thumbnail-sized bitmap once the preview unmounts.
      bitmap?.close();
      bitmap = null;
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
