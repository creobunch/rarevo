"use client";

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

/**
 * Drop-in replacement for a native <select>, drawn in the store's own style
 * instead of the browser's popup.
 *
 * It takes the same children (<option value="…">label</option>) and calls
 * `onChange` with a `{ target: { value } }` event, so swapping `<select` for
 * `<Select` is the whole migration. Accessibility follows the WAI-ARIA
 * select-only combobox pattern: a button with role="combobox" owning a
 * listbox; arrows, Home/End, Enter/Space, Escape, Tab and type-ahead work, and
 * a click outside closes it.
 *
 * A visually hidden native input carries `name`, `required` and
 * `autoComplete`, so forms still submit, constraint validation still runs and
 * browser autofill (country, region) still lands on a real option.
 */

interface OptionItem {
  value: string;
  label: string;
  disabled: boolean;
}

export interface SelectProps {
  id?: string;
  name?: string;
  value: string | number;
  onChange?: (event: { target: { value: string; name?: string } }) => void;
  children: React.ReactNode;
  className?: string;
  required?: boolean;
  disabled?: boolean;
  autoComplete?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}

function textOf(node: React.ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

function collectOptions(children: React.ReactNode): OptionItem[] {
  const items: OptionItem[] = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement<{ value?: string | number; disabled?: boolean; children?: React.ReactNode }>(child)) return;
    if (child.type === React.Fragment) {
      items.push(...collectOptions(child.props.children));
      return;
    }
    const label = textOf(child.props.children);
    items.push({
      value: child.props.value !== undefined ? String(child.props.value) : label,
      label,
      disabled: Boolean(child.props.disabled),
    });
  });
  return items;
}

const TYPEAHEAD_RESET_MS = 600;

export function Select({
  id,
  name,
  value,
  onChange,
  children,
  className = "",
  required,
  disabled,
  autoComplete,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
}: SelectProps) {
  const options = useMemo(() => collectOptions(children), [children]);
  const current = String(value ?? "");
  const selectedIndex = options.findIndex((option) => option.value === current);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", timer: 0 });
  const autoId = useId();
  const buttonId = id ?? `select-${autoId}`;
  const listId = `${buttonId}-listbox`;
  const optionId = (index: number) => `${buttonId}-option-${index}`;

  const enabledIndexes = useMemo(
    () => options.map((option, index) => (option.disabled ? -1 : index)).filter((index) => index >= 0),
    [options]
  );

  const commit = useCallback(
    (index: number) => {
      const option = options[index];
      if (!option || option.disabled) return;
      if (option.value !== current) onChange?.({ target: { value: option.value, name } });
      setOpen(false);
      buttonRef.current?.focus();
    },
    [options, current, onChange, name]
  );

  const openList = useCallback(
    (start?: number) => {
      if (disabled) return;
      setOpen(true);
      setActive(start ?? (selectedIndex >= 0 ? selectedIndex : enabledIndexes[0] ?? -1));
    },
    [disabled, selectedIndex, enabledIndexes]
  );

  // Close on a click outside.
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [open]);

  // Keep the active option in view.
  useEffect(() => {
    if (!open || active < 0) return;
    const element = listRef.current?.querySelector<HTMLElement>(`#${CSS.escape(optionId(active))}`);
    element?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active]);

  const move = (from: number, step: 1 | -1) => {
    if (enabledIndexes.length === 0) return from;
    const position = enabledIndexes.indexOf(from);
    if (position === -1) return step === 1 ? enabledIndexes[0] : enabledIndexes[enabledIndexes.length - 1];
    const next = Math.min(Math.max(position + step, 0), enabledIndexes.length - 1);
    return enabledIndexes[next];
  };

  const typeAhead = (key: string) => {
    window.clearTimeout(typed.current.timer);
    typed.current.text += key.toLowerCase();
    typed.current.timer = window.setTimeout(() => (typed.current.text = ""), TYPEAHEAD_RESET_MS);
    const query = typed.current.text;
    const from = open ? active : selectedIndex;
    const ordered = [...enabledIndexes.filter((i) => i > from), ...enabledIndexes.filter((i) => i <= from)];
    const match = ordered.find((i) => options[i].label.toLowerCase().startsWith(query));
    if (match === undefined) return;
    if (open) setActive(match);
    else commitQuietly(match);
  };

  // Closed type-ahead changes the value without opening, as a native select does.
  const commitQuietly = (index: number) => {
    const option = options[index];
    if (option && !option.disabled && option.value !== current) onChange?.({ target: { value: option.value, name } });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    const { key } = event;
    if (!open) {
      if (key === "ArrowDown" || key === "ArrowUp" || key === "Enter" || key === " ") {
        event.preventDefault();
        openList();
        return;
      }
      if (key === "Home" || key === "End") {
        event.preventDefault();
        openList(key === "Home" ? enabledIndexes[0] : enabledIndexes[enabledIndexes.length - 1]);
        return;
      }
      if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) typeAhead(key);
      return;
    }
    switch (key) {
      case "ArrowDown":
        event.preventDefault();
        setActive((i) => move(i, 1));
        break;
      case "ArrowUp":
        event.preventDefault();
        if (event.altKey) commit(active);
        else setActive((i) => move(i, -1));
        break;
      case "Home":
        event.preventDefault();
        setActive(enabledIndexes[0] ?? -1);
        break;
      case "End":
        event.preventDefault();
        setActive(enabledIndexes[enabledIndexes.length - 1] ?? -1);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (key === " " && typed.current.text) {
          typeAhead(key);
          break;
        }
        commit(active);
        break;
      case "Escape":
        event.preventDefault();
        setOpen(false);
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
        if (key.length === 1 && !event.ctrlKey && !event.metaKey) typeAhead(key);
    }
  };

  const triggerClass =
    className ||
    "block w-full rounded-brand border border-brand-border-strong bg-white px-3.5 py-2.5 text-sm text-brand-ink";

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        id={buttonId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        aria-required={required || undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={`${triggerClass} flex items-center justify-between gap-2 text-left transition-[border-color,box-shadow] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40 disabled:cursor-not-allowed disabled:opacity-50 ${
          open ? "ring-2 ring-brand-primary/30" : ""
        }`}
      >
        <span className={`truncate ${selected && selected.value !== "" ? "" : "opacity-60"}`}>
          {selected?.label.trim() || " "}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 flex-shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {/* Form plumbing: submission, validation and autofill. */}
      <input
        tabIndex={-1}
        aria-hidden="true"
        name={name}
        required={required}
        autoComplete={autoComplete}
        value={current}
        onChange={(event) => {
          const raw = event.target.value.trim().toLowerCase();
          const match = options.find((o) => o.value.toLowerCase() === raw || o.label.trim().toLowerCase() === raw);
          if (match) onChange?.({ target: { value: match.value, name } });
        }}
        onFocus={() => buttonRef.current?.focus()}
        className="pointer-events-none absolute bottom-0 left-1/2 h-px w-px opacity-0"
      />

      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-labelledby={ariaLabelledBy ?? buttonId}
        tabIndex={-1}
        className={`absolute left-0 right-0 z-50 mt-1.5 max-h-72 min-w-[12rem] origin-top overflow-y-auto rounded-brand-lg border border-brand-border bg-white p-1.5 shadow-elevated transition duration-150 ease-out ${
          open ? "visible scale-100 opacity-100" : "invisible pointer-events-none scale-95 opacity-0"
        }`}
      >
        {options.map((option, index) => {
          const isSelected = index === selectedIndex;
          const isActive = index === active;
          return (
            <li
              key={`${option.value}-${index}`}
              id={optionId(index)}
              role="option"
              aria-selected={isSelected}
              aria-disabled={option.disabled || undefined}
              onMouseEnter={() => !option.disabled && setActive(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => commit(index)}
              className={`flex cursor-pointer items-center justify-between gap-3 whitespace-pre rounded-brand px-3 py-2 text-sm ${
                option.disabled
                  ? "cursor-not-allowed text-brand-faint-ink"
                  : isActive
                    ? "bg-brand-tint text-brand-primary"
                    : "text-brand-ink"
              } ${isSelected ? "font-bold" : ""}`}
            >
              <span className="truncate">{option.label}</span>
              {isSelected && <Check aria-hidden="true" className="h-4 w-4 flex-shrink-0 text-brand-primary" />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
