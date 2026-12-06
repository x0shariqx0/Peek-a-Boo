"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";

/**
 * Fixed-row-height windowed list. Renders only the visible rows (+ overscan).
 * Ref API: scrollToIndex(i), focus().
 */
export const VirtualList = forwardRef(function VirtualList(
  { count, rowHeight, renderRow, overscan = 12, className = "", style, onNearEnd, label, onKeyDown, tabIndex },
  ref
) {
  const outer = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [height, setHeight] = useState(400);
  const frame = useRef(0);

  useEffect(() => {
    const el = outer.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => setHeight(el.clientHeight || 400));
    ro.observe(el);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, []);

  const scrollToIndex = useCallback(
    (i) => {
      const el = outer.current;
      if (!el) return;
      const top = i * rowHeight;
      if (top < el.scrollTop) el.scrollTop = top;
      else if (top + rowHeight > el.scrollTop + el.clientHeight) el.scrollTop = top + rowHeight - el.clientHeight;
    },
    [rowHeight]
  );

  useImperativeHandle(ref, () => ({
    scrollToIndex,
    focus: () => outer.current?.focus({ preventScroll: true }),
    resetScroll: () => {
      if (outer.current) outer.current.scrollTop = 0;
    },
  }));

  const first = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const last = Math.min(count, Math.ceil((scrollTop + height) / rowHeight) + overscan);

  useEffect(() => {
    if (onNearEnd && last >= count - overscan && count > 0) onNearEnd();
  }, [last, count, overscan, onNearEnd]);

  const rows = [];
  for (let i = first; i < last; i += 1) rows.push(renderRow(i));

  return (
    <div
      ref={outer}
      role="list"
      aria-label={label}
      tabIndex={tabIndex}
      onKeyDown={onKeyDown}
      onScroll={(e) => {
        // One render per frame, not per scroll event.
        const el = e.currentTarget;
        if (frame.current) return;
        frame.current = requestAnimationFrame(() => {
          frame.current = 0;
          setScrollTop(el.scrollTop);
        });
      }}
      className={`relative overflow-auto outline-none ${className}`}
      style={style}
    >
      <div style={{ height: count * rowHeight, position: "relative", contain: "layout style" }}>
        <div style={{ transform: `translateY(${first * rowHeight}px)` }}>{rows}</div>
      </div>
    </div>
  );
});
