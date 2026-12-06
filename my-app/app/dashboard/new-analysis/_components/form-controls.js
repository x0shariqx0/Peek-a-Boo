"use client";

import { useLayoutEffect, useRef } from "react";

/** A labelled form row with a one-line help text. */
export function Field({ label, help, children }) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 text-label font-semibold uppercase tracking-label text-fg-muted">{label}</div>
      {children}
      {help && <p className="mt-1.5 text-label leading-snug text-fg-muted">{help}</p>}
    </div>
  );
}

/**
 * Segmented control built on radio inputs (keyboard: arrow keys).
 * The selection is one pill moved with transform (DESIGN.md › Motion).
 */
export function Segmented({ name, value, onChange, options }) {
  const groupRef = useRef(null);
  const pillRef = useRef(null);
  const placed = useRef(false);

  useLayoutEffect(() => {
    const group = groupRef.current;
    const pill = pillRef.current;
    if (!group || !pill) return undefined;
    const place = () => {
      const el = group.querySelector('[data-checked="true"]');
      if (!el) {
        pill.style.opacity = "0";
        return;
      }
      if (!placed.current) {
        pill.style.transition = "none";
        requestAnimationFrame(() => pill.style.removeProperty("transition"));
        placed.current = true;
      }
      pill.style.opacity = "1";
      pill.style.transform = `translate(${el.offsetLeft}px, ${el.offsetTop}px)`;
      pill.style.width = `${el.offsetWidth}px`;
      pill.style.height = `${el.offsetHeight}px`;
    };
    place();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(place) : null;
    ro?.observe(group);
    return () => ro?.disconnect();
  }, [value, options]);

  return (
    <div
      ref={groupRef}
      role="radiogroup"
      aria-label={name}
      className="relative -ml-0.5 inline-flex max-w-full flex-wrap gap-0.5"
    >
      {/* Size is set once per change; only transform transitions. */}
      <span
        ref={pillRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 rounded-md bg-accent-weak opacity-0 transition-transform duration-(--dur-base) ease-[var(--ease-out)] motion-reduce:transition-none"
      />
      {options.map(([v, label]) => (
        <label
          key={v}
          data-checked={value === v ? "true" : "false"}
          className={`relative flex min-h-7 cursor-pointer items-center rounded-md px-3 py-1 text-dense transition-colors duration-(--dur-fast) has-[input:focus-visible]:outline has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-[var(--accent)] ${
            value === v ? "font-semibold text-fg-0" : "text-fg-2 hover:bg-bg-2 hover:text-fg-0"
          }`}
        >
          <input
            type="radio"
            name={name}
            value={v}
            checked={value === v}
            onChange={() => onChange(v)}
            className="sr-only"
          />
          {label}
        </label>
      ))}
    </div>
  );
}

/** Switch with a visible state word (colour is not the only signal). */
export function Toggle({ id, label, checked, onChange, disabled = false }) {
  return (
    <label htmlFor={id} className={`inline-flex min-h-6 items-center gap-2 text-sm ${disabled ? "opacity-50" : "cursor-pointer"}`}>
      <input
        id={id}
        type="checkbox"
        role="switch"
        aria-label={label}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={`relative h-[18px] w-8 shrink-0 rounded-md border transition-colors duration-(--dur-fast) peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--accent)] ${
          checked ? "border-fg-1 bg-fg-1" : "border-control bg-bg-2"
        }`}
      >
        <span
          className={`absolute left-[2px] top-[2px] h-3 w-3 rounded-sm transition-transform duration-(--dur-fast) ease-[var(--ease-out)] motion-reduce:transition-none ${
            checked ? "translate-x-[14px] bg-bg-0" : "translate-x-0 bg-fg-muted"
          }`}
        />
      </span>
      <span className="w-7 font-mono text-xs text-fg-2">{checked ? "on" : "off"}</span>
    </label>
  );
}
