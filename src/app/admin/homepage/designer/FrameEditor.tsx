"use client";

import React, { useRef } from "react";
import { Move } from "lucide-react";
import { SafeImage } from "@/components/storefront/ProductImage";
import { frameStyle, type ImageFrame } from "@/theme/home-design";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Drag-to-reposition for an image in a fixed frame, like moving a photo
 * inside a Canva frame: dragging right reveals more of the left side. The
 * gesture works with mouse, pen and touch (pointer events).
 */
export function useFrameDrag(frame: ImageFrame, onChange: (next: ImageFrame) => void) {
  const start = useRef<{ x: number; y: number; focusX: number; focusY: number; w: number; h: number } | null>(null);

  const onPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    start.current = { x: event.clientX, y: event.clientY, focusX: frame.focusX, focusY: frame.focusY, w: rect.width, h: rect.height };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  };
  const onPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const s = start.current;
    if (!s) return;
    // Moving by the frame's full width pans across the whole picture.
    const dx = ((event.clientX - s.x) / s.w) * 100 * (1.6 / frame.zoom);
    const dy = ((event.clientY - s.y) / s.h) * 100 * (1.6 / frame.zoom);
    onChange({ ...frame, focusX: Math.round(clamp(s.focusX - dx, 0, 100)), focusY: Math.round(clamp(s.focusY - dy, 0, 100)) });
  };
  const onPointerUp = (event: React.PointerEvent<HTMLElement>) => {
    start.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp };
}

/** A framed picture the merchant can drag to reposition, with an optional guide where copy sits. */
export function FrameEditor({
  frame,
  aspect,
  onChange,
  guide,
  maxWidth,
  rounded = "rounded-2xl",
}: {
  frame: ImageFrame;
  aspect: string;
  onChange: (next: ImageFrame) => void;
  /** Shaded area showing where the storefront puts text over this picture. */
  guide?: { label: string; className: string };
  maxWidth?: number;
  rounded?: string;
}) {
  const drag = useFrameDrag(frame, onChange);
  return (
    <div className="mx-auto w-full" style={{ maxWidth }}>
      <div
        {...drag}
        className={`group relative w-full cursor-grab touch-none select-none overflow-hidden bg-slate-200 ring-1 ring-slate-300 active:cursor-grabbing ${rounded}`}
        style={{ aspectRatio: aspect }}
      >
        <SafeImage src={frame.src} alt="" sizes="600px" className="object-cover pointer-events-none" style={frameStyle(frame)} />
        {guide && (
          <div className={`pointer-events-none absolute border-2 border-dashed border-white/80 bg-white/25 ${guide.className}`}>
            <span className="absolute left-2 top-2 rounded bg-slate-900/70 px-1.5 py-0.5 text-[10px] font-semibold text-white">
              {guide.label}
            </span>
          </div>
        )}
        <span className="pointer-events-none absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-slate-900/70 px-2.5 py-1 text-[11px] font-semibold text-white opacity-90">
          <Move className="h-3 w-3" /> Drag to move photo
        </span>
      </div>
    </div>
  );
}
