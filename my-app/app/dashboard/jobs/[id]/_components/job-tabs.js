"use client";

import { useLayoutEffect, useRef } from "react";

/** Accessible tab strip (arrow keys, Home/End). Badges carry text. */
export function JobTabs({ tabs, active, onChange }) {
  const refs = useRef({});
  const listRef = useRef(null);
  const barRef = useRef(null);
  const placed = useRef(false);

  // The crimson indicator is one bar moved with transform (DESIGN.md › Tabs).
  // It is written straight to the element: no re-render per move.
  useLayoutEffect(() => {
    const measure = () => {
      const el = refs.current[active];
      const barEl = barRef.current;
      if (!el || !barEl) return;
      // 100px base bar: scaling a 1px layer rasterizes into a grey smear.
      const next = `translateX(${el.offsetLeft}px) scaleX(${el.offsetWidth / 100})`;
      if (barEl.style.transform === next) return;
      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (placed.current) {
        // will-change only while a transform transition actually runs.
        if (!reduced) barEl.dataset.moving = "true";
      } else {
        barEl.style.transition = "none"; // first placement does not slide in from 0
        requestAnimationFrame(() => barEl.style.removeProperty("transition"));
        placed.current = true;
      }
      barEl.style.transform = next;
      barEl.style.opacity = "1";
    };
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro && listRef.current) ro.observe(listRef.current);
    return () => ro?.disconnect();
  }, [active, tabs]);

  const onKeyDown = (e) => {
    const i = tabs.findIndex((t) => t.id === active);
    let next = null;
    if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
    if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
    if (e.key === "Home") next = tabs[0];
    if (e.key === "End") next = tabs[tabs.length - 1];
    if (next) {
      e.preventDefault();
      onChange(next.id);
      refs.current[next.id]?.focus();
    }
  };
  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label="Job views"
      onKeyDown={onKeyDown}
      className="pkb-tabstrip relative flex gap-1 overflow-x-auto border-b border-line"
    >
      {tabs.map((t) => (
        <button
          key={t.id}
          ref={(el) => (refs.current[t.id] = el)}
          role="tab"
          id={`tab-${t.id}`}
          aria-selected={active === t.id}
          aria-controls={`panel-${t.id}`}
          tabIndex={active === t.id ? 0 : -1}
          onClick={() => onChange(t.id)}
          className={`flex items-center whitespace-nowrap px-3.5 py-2.5 text-dense transition-colors duration-(--dur-fast) ${
            active === t.id ? "font-semibold text-fg-0" : "text-fg-muted hover:text-fg-0"
          }`}
        >
          {t.label}
          {t.badge && (
            <span
              className={`pkb-badge tabular ml-2 rounded-sm px-1.5 py-px font-mono text-micro uppercase leading-4 tracking-wide ${
                t.badgeClass || "bg-bg-2 text-fg-muted"
              }`}
            >
              {t.badge}
            </span>
          )}
        </button>
      ))}
      <span
        ref={barRef}
        aria-hidden="true"
        className="pkb-tab-indicator"
        style={{ opacity: 0 }}
        onTransitionEnd={(e) => (e.currentTarget.dataset.moving = "false")}
      />
    </div>
  );
}

export function stateBadgeClass(state) {
  if (state === "completed") return "bg-ok/15 text-ok";
  if (state === "failed" || state === "rejected") return "bg-err/15 text-err";
  if (state === "cancelled" || state === "cancelling") return "bg-warn/15 text-warn";
  if (state) return "bg-accent-weak text-accent-text";
  return "bg-bg-2 text-fg-muted";
}
