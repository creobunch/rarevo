"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Crosshair,
  Eye,
  EyeOff,
  ExternalLink,
  ImagePlus,
  Monitor,
  Move,
  Plus,
  Redo2,
  RotateCcw,
  Smartphone,
  Trash2,
  Type,
  Undo2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { HeroSlideCanvas } from "@/components/storefront/sections/HeroCarousel";
import {
  HERO_SIZES,
  homeDesignSchema,
  type DesignSlide,
  type HomeDesign,
  type ImageFrame,
  type PlacedFrame,
} from "@/theme/home-design";
import { FrameEditor, useFrameDrag } from "./FrameEditor";

type Device = "desktop" | "mobile";
type Selection =
  | { kind: "slide"; index: number }
  | { kind: "banner" }
  | { kind: "split"; index: number }
  | { kind: "tile"; index: number }
  | { kind: "fabric" }
  | { kind: "story" }
  | { kind: "ticker" };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const sameSelection = (a: Selection, b: Selection) =>
  a.kind === b.kind && ("index" in a ? a.index : -1) === ("index" in b ? b.index : -1);

/** Where a text block may sit so it never runs off the banner. */
const TEXT_BOUNDS: Record<Device, { x: [number, number]; y: [number, number] }> = {
  desktop: { x: [2, 60], y: [18, 82] },
  mobile: { x: [43, 57], y: [22, 85] },
};

/**
 * Admin > Homepage Designer.
 *
 * A visual editor for the pictures and words on the home page, built for
 * someone who has never touched code: pick a block on the left, see it exactly
 * as shoppers will (desktop or phone), drag the headline where it reads best,
 * drag the photo to frame it, zoom with a slider, upload a new picture, type
 * new words. Nothing goes live until Publish; undo/redo cover every step.
 */
export function HomepageDesigner() {
  const [design, setDesign] = useState<HomeDesign | null>(null);
  const [defaults, setDefaults] = useState<HomeDesign | null>(null);
  const [published, setPublished] = useState("");
  const [past, setPast] = useState<HomeDesign[]>([]);
  const [future, setFuture] = useState<HomeDesign[]>([]);
  const [selection, setSelection] = useState<Selection>({ kind: "slide", index: 0 });
  const [device, setDevice] = useState<Device>("desktop");
  const [mode, setMode] = useState<"text" | "photo">("text");
  const [links, setLinks] = useState<{ label: string; href: string }[]>([]);
  const [status, setStatus] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // ------------------------------------------------------------------ load
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/home-design", { cache: "no-store" });
        const data = await res.json();
        if (!data.success) throw new Error(data.error?.message || "Could not load the design.");
        setDesign(data.data.design);
        setDefaults(data.data.defaults);
        setPublished(JSON.stringify(data.data.design));
      } catch (err) {
        setStatus({ tone: "error", text: (err as Error).message });
      }
    })();
    (async () => {
      try {
        const res = await fetch("/api/categories");
        const data = await res.json();
        const flat: { label: string; href: string }[] = [];
        const walk = (nodes: { name: string; slug: string; children?: unknown[] }[], prefix = "") => {
          for (const node of nodes || []) {
            flat.push({ label: `${prefix}${node.name}`, href: `/categories/${node.slug}` });
            walk((node.children as typeof nodes) || [], `${prefix}${node.name} › `);
          }
        };
        walk(data.data || []);
        setLinks(flat);
      } catch {
        // Links can still be typed by hand.
      }
    })();
  }, []);

  const dirty = design !== null && JSON.stringify(design) !== published;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // --------------------------------------------------------------- history
  // Drags fire many updates; consecutive ones within a short window share a
  // single undo step so one Ctrl+Z undoes the whole drag.
  const lastCommit = useRef(0);
  const designRef = useRef<HomeDesign | null>(design);
  designRef.current = design;

  const update = useCallback((recipe: (draft: HomeDesign) => HomeDesign, coalesce = false) => {
    const current = designRef.current;
    if (!current) return;
    const next = recipe(current);
    const now = Date.now();
    if (!coalesce || now - lastCommit.current > 600) {
      setPast((p) => [...p.slice(-49), current]);
      setFuture([]);
    }
    lastCommit.current = now;
    designRef.current = next;
    setDesign(next);
  }, []);

  const undo = useCallback(() => {
    const current = designRef.current;
    if (past.length === 0 || !current) return;
    const previous = past[past.length - 1];
    setPast(past.slice(0, -1));
    setFuture((f) => [current, ...f]);
    designRef.current = previous;
    setDesign(previous);
  }, [past]);

  const redo = useCallback(() => {
    const current = designRef.current;
    if (future.length === 0 || !current) return;
    const next = future[0];
    setFuture(future.slice(1));
    setPast((p) => [...p, current]);
    designRef.current = next;
    setDesign(next);
  }, [future]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select")) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  // ---------------------------------------------------------------- publish
  const publish = async () => {
    if (!design) return;
    const check = homeDesignSchema.safeParse(design);
    if (!check.success) {
      const issue = check.error.issues[0];
      setStatus({ tone: "error", text: `${issue.message} (${issue.path.join(" › ")})` });
      return;
    }
    setIsSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/home-design", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(design),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error?.message || "Could not publish.");
      setDesign(data.data);
      setPublished(JSON.stringify(data.data));
      setStatus({ tone: "ok", text: "Published. Your home page is updated." });
    } catch (err) {
      setStatus({ tone: "error", text: (err as Error).message });
    } finally {
      setIsSaving(false);
    }
  };

  const discard = () => {
    if (!published) return;
    if (!window.confirm("Discard all changes since the last publish?")) return;
    update(() => JSON.parse(published));
  };

  if (!design) {
    return (
      <div className="p-10 text-center text-sm text-slate-500">
        {status?.text ?? "Loading the designer…"}
      </div>
    );
  }

  // ------------------------------------------------------------- selection
  const blocks: { selection: Selection; label: string; hint: string; hidden?: boolean }[] = [
    ...design.slides.map((slide, index) => ({
      selection: { kind: "slide", index } as Selection,
      label: `Hero ${index + 1}: ${slide.title || "Untitled"}`,
      hint: "Top banner slider",
      hidden: !slide.enabled,
    })),
    { selection: { kind: "ticker" }, label: "Promise strip", hint: "Scrolling lines under the hero" },
    ...design.categories.map((tile, index) => ({
      selection: { kind: "tile", index } as Selection,
      label: `Room tile: ${tile.label}`,
      hint: "Shop by room",
    })),
    ...design.split.map((card, index) => ({
      selection: { kind: "split", index } as Selection,
      label: `${card.eyebrow || "Card"}: ${card.title}`,
      hint: "Showroom visit / members cards",
    })),
    { selection: { kind: "banner" }, label: `Wide banner: ${design.banner.title}`, hint: "Mid-page photo banner", hidden: !design.banner.enabled },
    { selection: { kind: "fabric" }, label: "Craft photo", hint: "Why Rarevo" },
    { selection: { kind: "story" }, label: "Story photo", hint: "Our story" },
  ];

  const selectedSlide = selection.kind === "slide" ? design.slides[selection.index] : null;

  const setSlide = (index: number, patch: Partial<DesignSlide>, coalesce = false) =>
    update((d) => ({ ...d, slides: d.slides.map((s, i) => (i === index ? { ...s, ...patch } : s)) }), coalesce);
  const setSlideFrame = (index: number, which: Device, patch: Partial<PlacedFrame>, coalesce = false) =>
    update(
      (d) => ({ ...d, slides: d.slides.map((s, i) => (i === index ? { ...s, [which]: { ...s[which], ...patch } } : s)) }),
      coalesce
    );

  const addSlide = () => {
    const base = selectedSlide ?? design.slides[0];
    const copy: DesignSlide = { ...structuredClone(base), id: `slide-${Date.now().toString(36)}`, title: `${base.title} (copy)` };
    update((d) => ({ ...d, slides: [...d.slides, copy] }));
    setSelection({ kind: "slide", index: design.slides.length });
  };

  const moveSlide = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= design.slides.length) return;
    update((d) => {
      const slides = [...d.slides];
      [slides[index], slides[target]] = [slides[target], slides[index]];
      return { ...d, slides };
    });
    setSelection({ kind: "slide", index: target });
  };

  const deleteSlide = (index: number) => {
    if (design.slides.length <= 1) {
      setStatus({ tone: "error", text: "Keep at least one hero slide. Hide it instead if you don't want it shown." });
      return;
    }
    if (!window.confirm("Delete this slide? You can undo this.")) return;
    update((d) => ({ ...d, slides: d.slides.filter((_, i) => i !== index) }));
    setSelection({ kind: "slide", index: Math.max(0, index - 1) });
  };

  // ----------------------------------------------------------------- render
  return (
    <div className="space-y-4 pb-24">
      {/* Toolbar */}
      <div className="sticky top-0 z-30 -mx-4 flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-100/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="mr-auto min-w-0">
          <h1 className="text-lg sm:text-xl font-bold font-heading text-slate-900">Homepage Designer</h1>
          <p className="text-[11px] text-slate-500">
            {dirty ? "Unpublished changes" : "Everything is published"} · Pick a block, then drag, type or upload.
          </p>
        </div>
        <div className="flex rounded-full bg-white p-1 ring-1 ring-slate-200" role="group" aria-label="Preview size">
          {(
            [
              ["desktop", Monitor, "Desktop"],
              ["mobile", Smartphone, "Phone"],
            ] as const
          ).map(([key, Icon, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setDevice(key)}
              aria-pressed={device === key}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                device === key ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>
        <button type="button" onClick={undo} disabled={past.length === 0} title="Undo (Ctrl+Z)" className="rounded-full bg-white p-2 ring-1 ring-slate-200 disabled:opacity-40">
          <Undo2 className="h-4 w-4" />
        </button>
        <button type="button" onClick={redo} disabled={future.length === 0} title="Redo (Ctrl+Shift+Z)" className="rounded-full bg-white p-2 ring-1 ring-slate-200 disabled:opacity-40">
          <Redo2 className="h-4 w-4" />
        </button>
        <a href="/" target="_blank" rel="noopener noreferrer" className="hidden sm:inline-flex items-center gap-1 rounded-full bg-white px-3 py-2 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
          <ExternalLink className="h-3.5 w-3.5" /> View site
        </a>
        <Button size="sm" variant="outline" onClick={discard} disabled={!dirty}>
          Discard
        </Button>
        <Button size="sm" variant="primary" onClick={publish} disabled={!dirty || isSaving}>
          {isSaving ? "Publishing…" : "Publish"}
        </Button>
      </div>

      {status && (
        <div
          role={status.tone === "error" ? "alert" : "status"}
          className={`rounded-brand border p-3 text-xs font-semibold ${
            status.tone === "ok" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {status.text}
        </div>
      )}

      {/* Blocks: a scrollable strip, so the canvas keeps the full width. */}
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Blocks on the home page · pick one to edit</p>
          <Button size="sm" variant="outline" className="gap-1.5" onClick={addSlide}>
            <Plus className="h-4 w-4" /> Add hero slide
          </Button>
        </div>
        <ul className="flex gap-2 overflow-x-auto pb-2">
            {blocks.map((block) => {
              const active = sameSelection(block.selection, selection);
              return (
                <li key={block.label + JSON.stringify(block.selection)} className="flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelection(block.selection)}
                    className={`w-52 rounded-brand px-3 py-2 text-left ring-1 transition-colors ${
                      active ? "bg-slate-900 text-white ring-slate-900" : "bg-white text-slate-800 ring-slate-200 hover:ring-slate-400"
                    }`}
                  >
                    <span className="block truncate text-xs font-semibold">
                      {block.hidden && <EyeOff className="mr-1 inline h-3 w-3" />}
                      {block.label}
                    </span>
                    <span className={`block text-[10px] ${active ? "text-white/70" : "text-slate-500"}`}>{block.hint}</span>
                  </button>
                </li>
              );
            })}
        </ul>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        {/* Canvas */}
        <section className="min-w-0 rounded-brand-xl bg-[repeating-conic-gradient(#e2e8f0_0_25%,#f1f5f9_0_50%)] [background-size:24px_24px] p-3 sm:p-6 ring-1 ring-slate-200">
          {selectedSlide && selection.kind === "slide" ? (
            <SlideCanvas
              slide={selectedSlide}
              device={device}
              mode={mode}
              onModeChange={setMode}
              onFrame={(patch) => setSlideFrame(selection.index, device, patch, true)}
            />
          ) : (
            <OtherCanvas design={design} selection={selection} device={device} update={update} />
          )}
        </section>

        {/* Inspector */}
        <aside className="space-y-4 rounded-brand-xl bg-white p-4 ring-1 ring-slate-200 xl:sticky xl:top-24 xl:self-start xl:max-h-[calc(100vh-7rem)] xl:overflow-y-auto">
          {selectedSlide && selection.kind === "slide" ? (
            <SlideInspector
              slide={selectedSlide}
              index={selection.index}
              count={design.slides.length}
              device={device}
              links={links}
              defaults={defaults?.slides[selection.index]}
              onChange={(patch) => setSlide(selection.index, patch)}
              onFrame={(which, patch, coalesce) => setSlideFrame(selection.index, which, patch, coalesce)}
              onMove={(dir) => moveSlide(selection.index, dir)}
              onDuplicate={addSlide}
              onDelete={() => deleteSlide(selection.index)}
            />
          ) : (
            <OtherInspector design={design} defaults={defaults} selection={selection} device={device} links={links} update={update} />
          )}
        </aside>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Hero slide canvas: drag the words, or drag the photo                        */
/* -------------------------------------------------------------------------- */

function SlideCanvas({
  slide,
  device,
  mode,
  onModeChange,
  onFrame,
}: {
  slide: DesignSlide;
  device: Device;
  mode: "text" | "photo";
  onModeChange: (mode: "text" | "photo") => void;
  onFrame: (patch: Partial<PlacedFrame>) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const textStart = useRef<{ x: number; y: number; textX: number; textY: number } | null>(null);
  const art = slide[device];
  const photoDrag = useFrameDrag(art, (next) => onFrame({ focusX: next.focusX, focusY: next.focusY }));
  const bounds = TEXT_BOUNDS[device];

  const onTextPointerDown = (event: React.PointerEvent) => {
    if (mode !== "text" || event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    textStart.current = { x: event.clientX, y: event.clientY, textX: art.textX, textY: art.textY };
    wrapRef.current?.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent) => {
    if (mode === "photo") return photoDrag.onPointerMove(event as React.PointerEvent<HTMLElement>);
    const s = textStart.current;
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!s || !rect) return;
    onFrame({
      textX: Math.round(clamp(s.textX + ((event.clientX - s.x) / rect.width) * 100, bounds.x[0], bounds.x[1])),
      textY: Math.round(clamp(s.textY + ((event.clientY - s.y) / rect.height) * 100, bounds.y[0], bounds.y[1])),
    });
  };
  const onPointerUp = (event: React.PointerEvent) => {
    textStart.current = null;
    photoDrag.onPointerUp(event as React.PointerEvent<HTMLElement>);
  };

  const width = device === "desktop" ? "100%" : 360;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <div className="flex rounded-full bg-white p-1 ring-1 ring-slate-200" role="group" aria-label="What dragging moves">
          <button
            type="button"
            onClick={() => onModeChange("text")}
            aria-pressed={mode === "text"}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${mode === "text" ? "bg-slate-900 text-white" : "text-slate-600"}`}
          >
            <Type className="h-3.5 w-3.5" /> Move text
          </button>
          <button
            type="button"
            onClick={() => onModeChange("photo")}
            aria-pressed={mode === "photo"}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${mode === "photo" ? "bg-slate-900 text-white" : "text-slate-600"}`}
          >
            <Move className="h-3.5 w-3.5" /> Move photo
          </button>
        </div>
        <span className="text-[11px] text-slate-500">
          {mode === "text" ? "Drag the headline to where it reads best." : "Drag the picture to frame it. Zoom in the panel."}
        </span>
      </div>

      <div className={device === "mobile" ? "mx-auto rounded-[44px] bg-slate-900 p-3 shadow-xl" : ""} style={{ width: device === "mobile" ? 384 : undefined, maxWidth: "100%" }}>
        <div
          ref={wrapRef}
          className={`relative mx-auto touch-none select-none overflow-hidden ${device === "mobile" ? "rounded-[32px]" : "rounded-2xl"} ${
            mode === "photo" ? "cursor-grab active:cursor-grabbing" : ""
          } bg-brand-ivory`}
          style={{ width, maxWidth: "100%" }}
          onPointerDown={mode === "photo" ? (photoDrag.onPointerDown as unknown as React.PointerEventHandler<HTMLDivElement>) : undefined}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <HeroSlideCanvas
            slide={slide}
            variant={device}
            editor={{
              onTextPointerDown,
              textClassName:
                mode === "text"
                  ? "cursor-move outline-dashed outline-2 outline-offset-[1.5cqw] outline-sky-500/80 hover:outline-sky-600"
                  : "pointer-events-none opacity-70",
            }}
          />
          {!slide.enabled && (
            <span className="absolute left-3 top-3 rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold text-white">
              Hidden on the site
            </span>
          )}
        </div>
      </div>
      <p className="text-center text-[11px] text-slate-500">
        {device === "desktop" ? `Desktop banner · ${HERO_SIZES.desktop.width}×${HERO_SIZES.desktop.height} looks sharpest` : `Phone banner · ${HERO_SIZES.mobile.width}×${HERO_SIZES.mobile.height} looks sharpest`}
        {" "}· Any photo works: drag and zoom to fit.
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Slide inspector                                                             */
/* -------------------------------------------------------------------------- */

function SlideInspector({
  slide,
  index,
  count,
  device,
  links,
  defaults,
  onChange,
  onFrame,
  onMove,
  onDuplicate,
  onDelete,
}: {
  slide: DesignSlide;
  index: number;
  count: number;
  device: Device;
  links: { label: string; href: string }[];
  defaults?: DesignSlide;
  onChange: (patch: Partial<DesignSlide>) => void;
  onFrame: (which: Device, patch: Partial<PlacedFrame>, coalesce?: boolean) => void;
  onMove: (dir: -1 | 1) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const art = slide[device];
  const other: Device = device === "desktop" ? "mobile" : "desktop";
  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <p className="mr-auto text-sm font-bold text-slate-900">Hero slide {index + 1}</p>
        <IconButton title={slide.enabled ? "Hide on the site" : "Show on the site"} onClick={() => onChange({ enabled: !slide.enabled })}>
          {slide.enabled ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
        </IconButton>
        <IconButton title="Move earlier" onClick={() => onMove(-1)} disabled={index === 0}>
          <ArrowUp className="h-4 w-4" />
        </IconButton>
        <IconButton title="Move later" onClick={() => onMove(1)} disabled={index === count - 1}>
          <ArrowDown className="h-4 w-4" />
        </IconButton>
        <IconButton title="Duplicate" onClick={onDuplicate}>
          <Copy className="h-4 w-4" />
        </IconButton>
        <IconButton title="Delete" onClick={onDelete}>
          <Trash2 className="h-4 w-4 text-rose-600" />
        </IconButton>
      </div>

      <Group title="Words">
        <Field label="Small line above the headline" value={slide.eyebrow} max={60} onChange={(v) => onChange({ eyebrow: v })} />
        <Field label="Headline" value={slide.title} max={80} onChange={(v) => onChange({ title: v })} />
        <Field label="Description (desktop only)" value={slide.subtitle} max={200} multiline onChange={(v) => onChange({ subtitle: v })} />
        <Field
          label="Highlight chips (one per line, desktop only)"
          value={slide.highlights.join("\n")}
          multiline
          max={170}
          onChange={(v) => onChange({ highlights: v.split("\n").map((l) => l.slice(0, 40)).slice(0, 4) })}
        />
        <Field label="Button text" value={slide.ctaText} max={30} onChange={(v) => onChange({ ctaText: v })} />
        <LinkField value={slide.href} links={links} onChange={(v) => onChange({ href: v })} />
        <div>
          <span className="mb-1 block text-[11px] font-semibold text-slate-600">Text colour</span>
          <div className="flex gap-2">
            {(["dark", "light"] as const).map((tone) => (
              <button
                key={tone}
                type="button"
                onClick={() => onChange({ tone })}
                aria-pressed={slide.tone === tone}
                className={`flex-1 rounded-brand px-3 py-2 text-xs font-semibold ring-1 ${
                  slide.tone === tone ? "ring-2 ring-slate-900" : "ring-slate-200"
                } ${tone === "dark" ? "bg-[#fffdf9] text-brand-primary-hover" : "bg-slate-800 text-white"}`}
              >
                {tone === "dark" ? "Dark text (light photos)" : "White text (dark photos)"}
              </button>
            ))}
          </div>
        </div>
      </Group>

      <Group title={device === "desktop" ? "Desktop photo" : "Phone photo"}>
        <PhotoField value={art.src} onChange={(src) => onFrame(device, { src, focusX: 50, focusY: 50, zoom: 1 })} />
        <ZoomField value={art.zoom} onChange={(zoom) => onFrame(device, { zoom }, true)} />
        <div className="flex flex-wrap gap-2">
          <SmallButton onClick={() => onFrame(device, { focusX: 50, focusY: 50, zoom: 1 })}>
            <Crosshair className="h-3.5 w-3.5" /> Centre photo
          </SmallButton>
          <SmallButton onClick={() => onFrame(other, { src: art.src, focusX: art.focusX, focusY: art.focusY, zoom: art.zoom })}>
            <Copy className="h-3.5 w-3.5" /> Use on {other === "mobile" ? "phone" : "desktop"} too
          </SmallButton>
        </div>
        <p className="text-[11px] text-slate-500">
          {device === "desktop"
            ? "Tip: photos with an empty left side leave room for the words."
            : "Tip: photos with an empty top leave room for the words."}{" "}
          Switch to {other === "mobile" ? "Phone" : "Desktop"} at the top to set that picture.
        </p>
      </Group>

      <Group title="Text position">
        <div className="flex flex-wrap gap-2">
          {(device === "desktop"
            ? [
                ["Left", { textX: 5, textY: 50 }],
                ["Centre", { textX: 31, textY: 50 }],
                ["Right", { textX: 58, textY: 50 }],
              ]
            : [
                ["Top", { textX: 50, textY: 30 }],
                ["Middle", { textX: 50, textY: 55 }],
                ["Bottom", { textX: 50, textY: 82 }],
              ]
          ).map(([label, pos]) => (
            <SmallButton key={label as string} onClick={() => onFrame(device, pos as Partial<PlacedFrame>)}>
              {label as string}
            </SmallButton>
          ))}
        </div>
        <p className="text-[11px] text-slate-500">Or drag the headline on the preview.</p>
      </Group>

      {defaults && (
        <button
          type="button"
          onClick={() => {
            if (window.confirm("Put this slide back to how it was originally designed?")) onChange({ ...defaults, id: slide.id });
          }}
          className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 hover:text-slate-900"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset this slide to the original
        </button>
      )}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Other blocks                                                                */
/* -------------------------------------------------------------------------- */

type Updater = (recipe: (draft: HomeDesign) => HomeDesign, coalesce?: boolean) => void;

function OtherCanvas({ design, selection, device, update }: { design: HomeDesign; selection: Selection; device: Device; update: Updater }) {
  const setFrame = (patch: (d: HomeDesign, f: ImageFrame) => HomeDesign) => (next: ImageFrame) => update((d) => patch(d, next), true);
  switch (selection.kind) {
    case "banner": {
      const which = device === "desktop" ? "desktop" : "mobile";
      return (
        <FrameEditor
          key={which}
          frame={design.banner[which]}
          aspect={which === "desktop" ? "2 / 1" : "2 / 3"}
          maxWidth={which === "desktop" ? undefined : 340}
          onChange={setFrame((d, f) => ({ ...d, banner: { ...d.banner, [which]: f } }))}
          guide={
            which === "desktop"
              ? { label: "Words go here", className: "inset-y-[10%] left-[3%] w-[42%] rounded-xl" }
              : { label: "Words go here", className: "inset-x-[6%] top-[4%] h-[34%] rounded-xl" }
          }
        />
      );
    }
    case "split":
      return (
        <FrameEditor
          frame={design.split[selection.index].image}
          aspect="3 / 4"
          maxWidth={320}
          rounded="rounded-t-[999px] rounded-b-2xl"
          onChange={setFrame((d, f) => ({ ...d, split: d.split.map((c, i) => (i === selection.index ? { ...c, image: f } : c)) }))}
        />
      );
    case "tile":
      return (
        <FrameEditor
          frame={design.categories[selection.index].image}
          aspect="4 / 5"
          maxWidth={300}
          onChange={setFrame((d, f) => ({ ...d, categories: d.categories.map((c, i) => (i === selection.index ? { ...c, image: f } : c)) }))}
        />
      );
    case "fabric":
      return <FrameEditor frame={design.fabricImage} aspect="4 / 5" maxWidth={380} rounded="rounded-[40px]" onChange={setFrame((d, f) => ({ ...d, fabricImage: f }))} />;
    case "story":
      return (
        <FrameEditor
          frame={design.storyImage}
          aspect="3 / 4"
          maxWidth={320}
          rounded="rounded-t-[999px] rounded-b-[40px]"
          onChange={setFrame((d, f) => ({ ...d, storyImage: f }))}
        />
      );
    case "ticker":
      return (
        <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl bg-brand-ink px-4 py-3 text-sm font-semibold text-white">
          <div className="flex flex-wrap gap-x-8 gap-y-1">
            {design.ticker.filter(Boolean).map((line, i) => (
              <span key={i}>✿ {line}</span>
            ))}
          </div>
        </div>
      );
    default:
      return null;
  }
}

function OtherInspector({
  design,
  defaults,
  selection,
  device,
  links,
  update,
}: {
  design: HomeDesign;
  defaults: HomeDesign | null;
  selection: Selection;
  device: Device;
  links: { label: string; href: string }[];
  update: Updater;
}) {
  const frameControls = (frame: ImageFrame, set: (patch: Partial<ImageFrame>, coalesce?: boolean) => void, title = "Photo") => (
    <Group title={title}>
      <PhotoField value={frame.src} onChange={(src) => set({ src, focusX: 50, focusY: 50, zoom: 1 })} />
      <ZoomField value={frame.zoom} onChange={(zoom) => set({ zoom }, true)} />
      <SmallButton onClick={() => set({ focusX: 50, focusY: 50, zoom: 1 })}>
        <Crosshair className="h-3.5 w-3.5" /> Centre photo
      </SmallButton>
    </Group>
  );

  switch (selection.kind) {
    case "banner": {
      const b = design.banner;
      const set = (patch: Partial<HomeDesign["banner"]>, coalesce = false) => update((d) => ({ ...d, banner: { ...d.banner, ...patch } }), coalesce);
      const which = device === "desktop" ? "desktop" : "mobile";
      return (
        <>
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold text-slate-900">Wide banner</p>
            <IconButton title={b.enabled ? "Hide on the site" : "Show on the site"} onClick={() => set({ enabled: !b.enabled })}>
              {b.enabled ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </IconButton>
          </div>
          <Group title="Words">
            <Field label="Small line above the headline" value={b.eyebrow} max={60} onChange={(v) => set({ eyebrow: v })} />
            <Field label="Headline" value={b.title} max={80} onChange={(v) => set({ title: v })} />
            <Field label="Description" value={b.body} max={300} multiline onChange={(v) => set({ body: v })} />
            <Field label="Button text" value={b.ctaLabel} max={30} onChange={(v) => set({ ctaLabel: v })} />
            <LinkField value={b.href} links={links} onChange={(v) => set({ href: v })} />
            <Field label="Photo description (for screen readers & Google)" value={b.alt} max={200} onChange={(v) => set({ alt: v })} />
          </Group>
          {frameControls(b[which], (patch, c) => set({ [which]: { ...b[which], ...patch } } as Partial<HomeDesign["banner"]>, c), which === "desktop" ? "Desktop photo" : "Phone photo")}
          {defaults && <ResetButton onClick={() => set(defaults.banner)} />}
        </>
      );
    }
    case "split": {
      const card = design.split[selection.index];
      const set = (patch: Partial<HomeDesign["split"][number]>, coalesce = false) =>
        update((d) => ({ ...d, split: d.split.map((c, i) => (i === selection.index ? { ...c, ...patch } : c)) }), coalesce);
      return (
        <>
          <p className="text-sm font-bold text-slate-900">{card.eyebrow || "Card"}</p>
          <Group title="Words">
            <Field label="Small line" value={card.eyebrow} max={60} onChange={(v) => set({ eyebrow: v })} />
            <Field label="Headline" value={card.title} max={80} onChange={(v) => set({ title: v })} />
            <Field label="Button text" value={card.cta} max={30} onChange={(v) => set({ cta: v })} />
            <LinkField value={card.href} links={links} onChange={(v) => set({ href: v })} />
            <Field label="Photo description" value={card.alt} max={200} onChange={(v) => set({ alt: v })} />
          </Group>
          {frameControls(card.image, (patch, c) => set({ image: { ...card.image, ...patch } }, c))}
          {defaults && <ResetButton onClick={() => set(defaults.split[selection.index])} />}
        </>
      );
    }
    case "tile": {
      const tile = design.categories[selection.index];
      const set = (patch: Partial<HomeDesign["categories"][number]>, coalesce = false) =>
        update((d) => ({ ...d, categories: d.categories.map((c, i) => (i === selection.index ? { ...c, ...patch } : c)) }), coalesce);
      return (
        <>
          <p className="text-sm font-bold text-slate-900">Style tile</p>
          <Group title="Words">
            <Field label="Name" value={tile.label} max={40} onChange={(v) => set({ label: v })} />
            <Field label="Short note" value={tile.note} max={60} onChange={(v) => set({ note: v })} />
          </Group>
          {frameControls(tile.image, (patch, c) => set({ image: { ...tile.image, ...patch } }, c))}
          {defaults?.categories[selection.index] && <ResetButton onClick={() => set(defaults.categories[selection.index])} />}
        </>
      );
    }
    case "fabric":
      return (
        <>
          <p className="text-sm font-bold text-slate-900">Craft photo</p>
          {frameControls(design.fabricImage, (patch, c) => update((d) => ({ ...d, fabricImage: { ...d.fabricImage, ...patch } }), c))}
          {defaults && <ResetButton onClick={() => update((d) => ({ ...d, fabricImage: defaults.fabricImage }))} />}
        </>
      );
    case "story":
      return (
        <>
          <p className="text-sm font-bold text-slate-900">Story photo</p>
          {frameControls(design.storyImage, (patch, c) => update((d) => ({ ...d, storyImage: { ...d.storyImage, ...patch } }), c))}
          {defaults && <ResetButton onClick={() => update((d) => ({ ...d, storyImage: defaults.storyImage }))} />}
        </>
      );
    case "ticker":
      return (
        <>
          <p className="text-sm font-bold text-slate-900">Promise strip</p>
          <Field
            label="One line per message (up to 10)"
            value={design.ticker.join("\n")}
            multiline
            rows={7}
            max={900}
            onChange={(v) => update((d) => ({ ...d, ticker: v.split("\n").map((l) => l.slice(0, 80)).slice(0, 10) }), true)}
          />
          {defaults && <ResetButton onClick={() => update((d) => ({ ...d, ticker: defaults.ticker }))} />}
        </>
      );
    default:
      return null;
  }
}

/* -------------------------------------------------------------------------- */
/* Small form pieces                                                           */
/* -------------------------------------------------------------------------- */

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3 border-t border-slate-100 pt-3">
      <legend className="sr-only">{title}</legend>
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{title}</p>
      {children}
    </fieldset>
  );
}

function Field({
  label,
  value,
  onChange,
  max,
  multiline = false,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  max: number;
  multiline?: boolean;
  rows?: number;
}) {
  const common = {
    value,
    maxLength: max,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
    className: "w-full rounded-brand border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none",
  };
  return (
    <label className="block">
      <span className="mb-1 flex justify-between text-[11px] font-semibold text-slate-600">
        {label}
        <span className="font-normal text-slate-400">
          {value.length}/{max}
        </span>
      </span>
      {multiline ? <textarea rows={rows} {...common} /> : <input type="text" {...common} />}
    </label>
  );
}

function LinkField({ value, links, onChange }: { value: string; links: { label: string; href: string }[]; onChange: (v: string) => void }) {
  const presets = useMemo(
    () => [
      { label: "All products", href: "/products" },
      { label: "New in", href: "/products?sort=newest" },
      { label: "Best sellers", href: "/products?sort=bestselling" },
      ...links,
      { label: "Our story", href: "/about" },
      { label: "Book a private visit", href: "/visit" },
      { label: "Members' lounge", href: "/members" },
      { label: "Care guide", href: "/care-guide" },
      { label: "Contact", href: "/contact" },
    ],
    [links]
  );
  const known = presets.some((p) => p.href === value);
  const [custom, setCustom] = useState(!known);
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-semibold text-slate-600">Button opens</span>
      <select
        value={custom ? "__custom" : value}
        onChange={(e) => {
          if (e.target.value === "__custom") return setCustom(true);
          setCustom(false);
          onChange(e.target.value);
        }}
        className="w-full rounded-brand border border-slate-200 bg-white px-3 py-2 text-sm"
      >
        {presets.map((p) => (
          <option key={p.href + p.label} value={p.href}>
            {p.label}
          </option>
        ))}
        <option value="__custom">Another page (type the address)…</option>
      </select>
      {custom && (
        <input
          type="text"
          value={value}
          placeholder="/products?size=4-5Y"
          onChange={(e) => onChange(e.target.value)}
          className="mt-2 w-full rounded-brand border border-slate-200 bg-white px-3 py-2 text-sm"
        />
      )}
    </label>
  );
}

function PhotoField({ value, onChange }: { value: string; onChange: (src: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-2">
      {open ? (
        <div className="space-y-2">
          <ImageUploader
            compact
            label="Upload a new photo"
            onUploaded={(url) => {
              onChange(url);
              setOpen(false);
            }}
          />
          <button type="button" onClick={() => setOpen(false)} className="text-[11px] font-semibold text-slate-500">
            Cancel
          </button>
        </div>
      ) : (
        <SmallButton onClick={() => setOpen(true)}>
          <ImagePlus className="h-3.5 w-3.5" /> Replace photo
        </SmallButton>
      )}
      <p className="truncate text-[10px] text-slate-400" title={value}>
        {value}
      </p>
    </div>
  );
}

function ZoomField({ value, onChange }: { value: number; onChange: (zoom: number) => void }) {
  return (
    <label className="block">
      <span className="mb-1 flex justify-between text-[11px] font-semibold text-slate-600">
        Zoom <span className="font-normal text-slate-400">{Math.round(value * 100)}%</span>
      </span>
      <input type="range" min={1} max={3} step={0.05} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-slate-900" />
    </label>
  );
}

function SmallButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:ring-slate-400"
    >
      {children}
    </button>
  );
}

function IconButton({ children, title, onClick, disabled }: { children: React.ReactNode; title: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className="rounded-full bg-white p-1.5 text-slate-700 ring-1 ring-slate-200 hover:ring-slate-400 disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function ResetButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={() => {
        if (window.confirm("Put this block back to how it was originally designed?")) onClick();
      }}
      className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 hover:text-slate-900"
    >
      <RotateCcw className="h-3.5 w-3.5" /> Reset to the original
    </button>
  );
}
