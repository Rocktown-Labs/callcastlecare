import { cn } from "@callcastlecare/ui/lib/utils";
import { Crosshair, Minus, Plus, RotateCcw, Trash2, Undo2 } from "lucide-react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  AERIAL_ATTRIBUTION,
  AERIAL_DEFAULT_ZOOM,
  AERIAL_MAX_NATIVE_ZOOM,
  AERIAL_MAX_ZOOM,
  AERIAL_MIN_ZOOM,
  AERIAL_TILE_SIZE,
  getAerialTileUrl,
} from "@/lib/pressure-washing/aerial-config";
import { MAX_PRESSURE_WASHING_POLYGON_VERTICES } from "@/lib/pressure-washing/draft";
import {
  latLngToWorldPixel,
  worldPixelToLatLng,
} from "@/lib/pressure-washing/geo";
import type { LatLng, Point } from "@/lib/pressure-washing/geo";

const MAP_HEIGHT = 300;
const TAP_SLOP_PX = 8;

type DragState =
  | { kind: "vertex"; index: number; pointerId: number }
  | {
      kind: "background";
      moved: boolean;
      pointerId: number;
      start: Point;
      startCenter: Point;
    };

export interface AerialDrawMapProps {
  center: LatLng;
  /** Set when the center is a placeholder, not the customer's address. */
  centerNotice: string | null;
  measuredSqft: number | null;
  onPolygonChange: (polygon: LatLng[]) => void;
  polygon: LatLng[];
}

const MapIconButton = ({
  children,
  disabled,
  label,
  onClick,
}: {
  children: React.ReactNode;
  disabled?: boolean;
  label: string;
  onClick: () => void;
}) => (
  <button
    aria-label={label}
    className="flex size-11 items-center justify-center rounded-xl bg-white text-slate-950 shadow-lg disabled:opacity-40"
    disabled={disabled}
    onClick={onClick}
    type="button"
  >
    {children}
  </button>
);

const MapTextButton = ({
  children,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) => (
  <button
    className={cn(
      "flex h-11 min-w-0 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2 text-[13px] font-semibold text-slate-700 sm:gap-2 sm:text-sm",
      "[&_svg]:size-3.5 [&_svg]:shrink-0 sm:[&_svg]:size-4",
      "disabled:opacity-40"
    )}
    disabled={disabled}
    onClick={onClick}
    type="button"
  >
    {children}
  </button>
);

const eventToLocal = (event: ReactPointerEvent<SVGSVGElement>) => {
  const rect = event.currentTarget.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
};

const AerialDrawMapClient = ({
  center,
  centerNotice,
  measuredSqft,
  onPolygonChange,
  polygon,
}: AerialDrawMapProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const dragPreviewRef = useRef<{ index: number; point: LatLng } | null>(null);
  const [dragPreview, setDragPreview] = useState<{
    index: number;
    point: LatLng;
  } | null>(null);
  const [width, setWidth] = useState(360);
  const [zoom, setZoom] = useState(AERIAL_DEFAULT_ZOOM);
  const [viewCenter, setViewCenter] = useState<LatLng>(center);
  // Load result per tile key, so failure is judged on the tiles in view now.
  const [tileStatus, setTileStatus] = useState<
    Record<string, "error" | "loaded">
  >({});

  // Recenter when the address (center prop) changes.
  useEffect(() => {
    // eslint-disable-next-line react/react-compiler -- Follow the address prop while keeping pan state local.
    setViewCenter({ lat: center.lat, lng: center.lng });
  }, [center.lat, center.lng]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return;
    }
    setWidth(element.clientWidth || 360);
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        setWidth(Math.max(240, Math.round(entry.contentRect.width)));
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const tileZoom = Math.min(zoom, AERIAL_MAX_NATIVE_ZOOM);
  const displayTileSize = AERIAL_TILE_SIZE * 2 ** (zoom - tileZoom);
  const centerWorld = latLngToWorldPixel(viewCenter, zoom);
  const origin = {
    x: centerWorld.x - width / 2,
    y: centerWorld.y - MAP_HEIGHT / 2,
  };

  const tiles = useMemo(() => {
    const tileCount = 2 ** tileZoom;
    const startX = Math.floor(origin.x / displayTileSize);
    const endX = Math.floor((origin.x + width) / displayTileSize);
    const startY = Math.floor(origin.y / displayTileSize);
    const endY = Math.floor((origin.y + MAP_HEIGHT) / displayTileSize);
    const result: { key: string; left: number; top: number; url: string }[] =
      [];
    for (let tileX = startX; tileX <= endX; tileX += 1) {
      for (let tileY = startY; tileY <= endY; tileY += 1) {
        if (tileY >= 0 && tileY < tileCount) {
          const wrappedX = ((tileX % tileCount) + tileCount) % tileCount;
          result.push({
            key: `${tileZoom}-${wrappedX}-${tileY}`,
            left: tileX * displayTileSize - origin.x,
            top: tileY * displayTileSize - origin.y,
            url: getAerialTileUrl(tileZoom, wrappedX, tileY),
          });
        }
      }
    }
    return result;
  }, [displayTileSize, origin.x, origin.y, tileZoom, width]);

  const updateTileStatus = (key: string, status: "error" | "loaded") => {
    setTileStatus((current) => {
      const visibleKeys = new Set(tiles.map((tile) => tile.key));
      const next: Record<string, "error" | "loaded"> = {};
      for (const existingKey of Object.keys(current)) {
        const existingStatus = current[existingKey];
        if (visibleKeys.has(existingKey) && existingStatus) {
          next[existingKey] = existingStatus;
        }
      }
      next[key] = status;
      return next;
    });
  };

  // Only declare failure once every visible tile has errored. Tiles stay mounted so a
  // transient error can recover when the view changes.
  const imageryFailed =
    tiles.length > 0 && tiles.every(({ key }) => tileStatus[key] === "error");

  const toScreen = (point: LatLng) => {
    const world = latLngToWorldPixel(point, zoom);
    return { x: world.x - origin.x, y: world.y - origin.y };
  };

  const localToLatLng = (local: Point) =>
    worldPixelToLatLng({ x: origin.x + local.x, y: origin.y + local.y }, zoom);

  const clearDrag = () => {
    dragRef.current = null;
    dragPreviewRef.current = null;
    setDragPreview(null);
  };

  const handlePointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    // Ignore a second finger while one drag is active (pinch on touch screens)
    // and ignore right/middle clicks so they do not drop a driveway corner.
    if (dragRef.current || !event.isPrimary || event.button !== 0) {
      return;
    }
    const target = event.target as SVGElement;
    const { vertexIndex } = target.dataset;
    if (typeof event.currentTarget.setPointerCapture === "function") {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (vertexIndex !== undefined) {
      dragRef.current = {
        index: Number(vertexIndex),
        kind: "vertex",
        pointerId: event.pointerId,
      };
      return;
    }
    dragRef.current = {
      kind: "background",
      moved: false,
      pointerId: event.pointerId,
      start: eventToLocal(event),
      startCenter: centerWorld,
    };
  };

  const handlePointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    const local = eventToLocal(event);
    if (drag.kind === "vertex") {
      if (drag.index < 0 || drag.index >= polygon.length) {
        clearDrag();
        return;
      }
      const point = localToLatLng(local);
      dragPreviewRef.current = { index: drag.index, point };
      setDragPreview({ index: drag.index, point });
      return;
    }
    const dx = local.x - drag.start.x;
    const dy = local.y - drag.start.y;
    if (!drag.moved && Math.hypot(dx, dy) < TAP_SLOP_PX) {
      return;
    }
    drag.moved = true;
    setViewCenter(
      worldPixelToLatLng(
        { x: drag.startCenter.x - dx, y: drag.startCenter.y - dy },
        zoom
      )
    );
  };

  const handlePointerUp = (event: ReactPointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    dragRef.current = null;
    if (drag.kind === "vertex") {
      const preview = dragPreviewRef.current;
      dragPreviewRef.current = null;
      setDragPreview(null);
      if (
        preview &&
        preview.index === drag.index &&
        preview.index >= 0 &&
        preview.index < polygon.length
      ) {
        const previous = polygon[preview.index];
        if (
          previous &&
          (previous.lat !== preview.point.lat ||
            previous.lng !== preview.point.lng)
        ) {
          const next = [...polygon];
          next[preview.index] = preview.point;
          onPolygonChange(next);
        }
      }
      return;
    }
    if (drag.moved || polygon.length >= MAX_PRESSURE_WASHING_POLYGON_VERTICES) {
      return;
    }
    onPolygonChange([...polygon, localToLatLng(eventToLocal(event))]);
  };

  const displayedPolygon =
    dragPreview && dragPreview.index >= 0 && dragPreview.index < polygon.length
      ? polygon.map((point, index) =>
          index === dragPreview.index ? dragPreview.point : point
        )
      : polygon;
  const screenPoints = displayedPolygon.map(toScreen);
  const pointsAttribute = screenPoints
    .map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");

  return (
    <div className="grid gap-2">
      <div
        className="relative overflow-hidden rounded-2xl border border-slate-300 bg-slate-800"
        ref={containerRef}
        style={{ height: MAP_HEIGHT }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-slate-100"
          data-testid={imageryFailed ? "aerial-fallback-grid" : undefined}
          style={{
            backgroundImage:
              "linear-gradient(#cbd5e1 1px, transparent 1px), linear-gradient(90deg, #cbd5e1 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        {tiles.map((tile) => (
          <img
            alt=""
            className="pointer-events-none absolute max-w-none select-none"
            draggable={false}
            key={tile.key}
            onError={() => updateTileStatus(tile.key, "error")}
            onLoad={() => updateTileStatus(tile.key, "loaded")}
            src={tile.url}
            style={{
              height: displayTileSize,
              left: tile.left,
              top: tile.top,
              width: displayTileSize,
            }}
          />
        ))}

        <svg
          aria-label="Driveway drawing area. Tap to add corners. Drag a corner to adjust. Drag the map to move it."
          className="absolute inset-0 size-full cursor-crosshair touch-none"
          onLostPointerCapture={clearDrag}
          onPointerCancel={clearDrag}
          onPointerDown={handlePointerDown}
          onPointerLeave={clearDrag}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          role="application"
        >
          {screenPoints.length >= 3 ? (
            <polygon
              className="fill-lime-300/35 stroke-lime-300"
              points={pointsAttribute}
              strokeWidth={3}
            />
          ) : null}
          {screenPoints.length === 2 ? (
            <polyline
              className="fill-none stroke-lime-300"
              points={pointsAttribute}
              strokeWidth={3}
            />
          ) : null}
          {screenPoints.map((point, index) => (
            <g key={`vertex-${String(index)}`}>
              <circle
                className="fill-transparent"
                cx={point.x}
                cy={point.y}
                data-vertex-index={index}
                r={20}
              />
              <circle
                className="pointer-events-none fill-white stroke-slate-950"
                cx={point.x}
                cy={point.y}
                r={8}
                strokeWidth={3}
              />
            </g>
          ))}
        </svg>

        <div className="pointer-events-none absolute left-2 top-2 flex flex-wrap gap-2">
          {centerNotice ? (
            <span className="rounded-full bg-amber-300 px-3 py-1 text-xs font-bold text-slate-950 shadow">
              {centerNotice}
            </span>
          ) : null}
          <span
            className="rounded-full bg-slate-950/85 px-3 py-1 text-xs font-bold text-white shadow"
            data-testid="aerial-measured-sqft"
          >
            {measuredSqft === null
              ? `${polygon.length} of 3+ corners`
              : `${measuredSqft.toLocaleString()} sq ft drawn`}
          </span>
        </div>

        <div className="absolute right-2 top-2 grid gap-2">
          <MapIconButton
            disabled={zoom >= AERIAL_MAX_ZOOM}
            label="Zoom in"
            onClick={() => setZoom((current) => current + 1)}
          >
            <Plus className="size-5" />
          </MapIconButton>
          <MapIconButton
            disabled={zoom <= AERIAL_MIN_ZOOM}
            label="Zoom out"
            onClick={() => setZoom((current) => current - 1)}
          >
            <Minus className="size-5" />
          </MapIconButton>
          <MapIconButton
            label="Recenter on address"
            onClick={() => setViewCenter(center)}
          >
            <Crosshair className="size-5" />
          </MapIconButton>
        </div>

        <p className="pointer-events-none absolute bottom-1 right-2 left-2 text-right text-[10px] leading-tight text-white/90 drop-shadow">
          {AERIAL_ATTRIBUTION}
        </p>
        {imageryFailed ? (
          <p className="pointer-events-none absolute inset-x-2 bottom-6 rounded-xl bg-white/95 p-2 text-xs font-semibold text-slate-700 shadow">
            Aerial imagery did not load. You can still draw on the grid, or pick
            a size below.
          </p>
        ) : null}
      </div>

      <div
        className="grid grid-cols-3 gap-1.5 sm:gap-2"
        data-testid="aerial-draw-actions"
      >
        <MapTextButton
          disabled={polygon.length === 0}
          onClick={() => onPolygonChange(polygon.slice(0, -1))}
        >
          <Undo2 aria-hidden="true" />
          Undo
        </MapTextButton>
        <MapTextButton
          disabled={polygon.length === 0}
          onClick={() => onPolygonChange([])}
        >
          <Trash2 aria-hidden="true" />
          Clear
        </MapTextButton>
        <MapTextButton
          disabled={polygon.length === 0}
          onClick={() => {
            onPolygonChange([]);
            setViewCenter(center);
          }}
        >
          <RotateCcw aria-hidden="true" />
          Redraw
        </MapTextButton>
      </div>
    </div>
  );
};

/**
 * Lightweight slippy-map draw tool. Tap to add corners, drag a corner to adjust,
 * drag the map to pan. Only renders after mount because it measures the DOM and
 * loads remote tiles (TanStack Start SSR safe).
 */
export const AerialDrawMap = (props: AerialDrawMapProps) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react/react-compiler -- Client-only mount gate: the map measures the DOM and loads remote tiles.
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return (
      <div
        className="flex items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-sm text-slate-500"
        style={{ height: MAP_HEIGHT }}
      >
        Loading aerial view...
      </div>
    );
  }

  return <AerialDrawMapClient {...props} />;
};
