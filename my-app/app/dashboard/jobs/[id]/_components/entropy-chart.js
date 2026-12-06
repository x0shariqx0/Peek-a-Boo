"use client";

import { useCallback, useId, useMemo, useRef, useState } from "react";

const NO_POINTS = [];

const W = 1000; // viewBox units; the SVG stretches horizontally
const H = 220;
const MAX = 8;
const GRID = [0, 2, 4, 6, 8];
const SLOTS = 7; // --sec-1 … --sec-7 (globals.css); later sections fold to neutral

function hex(n) {
  return `0x${Math.max(0, Math.round(n)).toString(16)}`;
}

function bytes(n) {
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  if (n >= 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${n} B`;
}

function parseOffset(v) {
  if (typeof v === "number") return v;
  if (typeof v === "string") return v.startsWith("0x") ? parseInt(v, 16) : Number(v);
  return 0;
}

/** Colour slot for the i-th section in file order; fixed, never cycled. */
function sectionColor(i) {
  return i < SLOTS ? `var(--sec-${i + 1})` : "var(--fg-muted)";
}

/**
 * Section colours keyed by each section's index in `sections`, assigned in
 * file order exactly as the entropy chart assigns them, so other views (the
 * PE section table) can wear the same colour per section.
 */
export function sectionColorsByIndex(sections = []) {
  const order = sections
    .map((s, i) => ({ i, start: parseOffset(s.raw_offset), size: Number(s.raw_size) || 0 }))
    .filter((s) => s.size > 0)
    .sort((a, b) => a.start - b.start);
  const out = {};
  order.forEach((s, k) => {
    out[s.i] = sectionColor(k);
  });
  return out;
}

/**
 * Monotone cubic (Fritsch–Carlson) path through the samples. It never
 * overshoots, so peaks and troughs stay at the measured values while the
 * staircase of block samples reads as one continuous profile.
 */
function monotonePath(pts) {
  const n = pts.length;
  if (n < 2) return n ? `M${pts[0][0]},${pts[0][1]}` : "";
  const dx = [];
  const m = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1][0] - pts[i][0]);
    m.push(dx[i] ? (pts[i + 1][1] - pts[i][1]) / dx[i] : 0);
  }
  const t = [m[0]];
  for (let i = 1; i < n - 1; i++) t.push(m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2);
  t.push(m[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      t[i] = 0;
      t[i + 1] = 0;
      continue;
    }
    const a = t[i] / m[i];
    const b = t[i + 1] / m[i];
    const s = a * a + b * b;
    if (s > 9) {
      const k = 3 / Math.sqrt(s);
      t[i] = k * a * m[i];
      t[i + 1] = k * b * m[i];
    }
  }
  const f = (v) => v.toFixed(2);
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += `C${f(pts[i][0] + h)},${f(pts[i][1] + t[i] * h)} ${f(pts[i + 1][0] - h)},${f(pts[i + 1][1] - t[i + 1] * h)} ${f(pts[i + 1][0])},${f(pts[i + 1][1])}`;
  }
  return d;
}

/**
 * File entropy profile (bits per byte, 0–8) across file offsets.
 * Each PE section owns a colour (file order): its span is tinted, the curve
 * takes the section's colour inside it, and a labelled section map runs under
 * the plot. A legend names every section with its size and mean entropy;
 * hovering a legend entry or the plot highlights that section. The crosshair
 * tooltip follows the pointer or the arrow keys. Reports without a profile
 * (older cached results) fall back to one bar per section.
 */
export function EntropyChart({ entropy, sections = [], fileSize }) {
  const points = entropy?.points || NO_POINTS;
  const size = entropy?.file_size || fileSize || 0;
  const threshold = entropy?.threshold ?? 7.2;
  const block = entropy?.block_size || (points.length ? size / points.length : 0);
  const ref = useRef(null);
  const uid = useId().replace(/:/g, "");
  const [hover, setHover] = useState(null);
  const [focusSec, setFocusSec] = useState(null);
  const [pinned, setPinned] = useState(null);

  const bands = useMemo(
    () =>
      sections
        .map((s) => ({ name: s.name || "(unnamed)", start: parseOffset(s.raw_offset), size: Number(s.raw_size) || 0, entropy: Number(s.entropy) }))
        .filter((s) => s.size > 0 && size > 0)
        .sort((a, b) => a.start - b.start)
        .map((b, i) => ({ ...b, end: Math.min(size, b.start + b.size), color: sectionColor(i), key: `${b.name}-${i}` })),
    [sections, size]
  );

  const bandAt = useCallback((offset) => bands.find((b) => offset >= b.start && offset < b.end) || null, [bands]);
  const regionName = useCallback(
    (offset) => bandAt(offset)?.name || (bands.length && offset >= bands[0].start ? "overlay" : "headers"),
    [bands, bandAt]
  );

  const x = useCallback((offset) => (size ? (offset / size) * W : 0), [size]);
  const y = (e) => H - (Math.min(MAX, Math.max(0, e)) / MAX) * H;

  const { line, area } = useMemo(() => {
    if (!points.length || !size) return { line: "", area: "" };
    const coords = points.map(([off, e]) => [x(off + block / 2), y(e)]);
    // Hold the first and last sample out to the file edges so the profile spans 0…size.
    coords.unshift([0, coords[0][1]]);
    coords.push([W, coords.at(-1)[1]]);
    const l = monotonePath(coords);
    return { line: l, area: `${l}L${W},${H}L0,${H}Z` };
  }, [points, size, block, x]);

  // Gaps not covered by a section (headers, overlay, alignment) are drawn neutral.
  const spans = useMemo(() => {
    if (!size) return [];
    const out = [];
    let cur = 0;
    for (const b of bands) {
      if (b.start > cur) out.push({ start: cur, end: b.start, color: "var(--fg-muted)", key: `gap-${cur}`, neutral: true });
      out.push(b);
      cur = Math.max(cur, b.end);
    }
    if (cur < size) out.push({ start: cur, end: size, color: "var(--fg-muted)", key: `gap-${cur}`, neutral: true });
    return out;
  }, [bands, size]);

  const pick = (clientX) => {
    const el = ref.current;
    if (!el || !points.length) return;
    const r = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    setHover(Math.min(points.length - 1, Math.floor(ratio * points.length)));
  };

  const onKey = (e) => {
    if (!points.length) return;
    const last = points.length - 1;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const step = e.shiftKey ? 10 : 1;
      setHover((h) => Math.min(last, Math.max(0, (h ?? 0) + (e.key === "ArrowRight" ? step : -step))));
    }
    if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      setHover(e.key === "Home" ? 0 : last);
    }
    if (e.key === "Escape") setHover(null);
  };

  const high = entropy?.high_regions || [];
  const hp = hover != null ? points[hover] : null;
  const hoverBand = hp ? bandAt(hp[0]) : null;
  const activeKey = hoverBand?.key ?? focusSec ?? pinned;
  const hoverLeft = hp ? ((hp[0] + block / 2) / size) * 100 : 0;
  const hoverColor = hp ? hoverBand?.color || "var(--fg-muted)" : null;
  const hot = hp && hp[1] >= threshold;

  const summary = points.length
    ? `File entropy profile: overall ${entropy.overall?.toFixed(2)} bits per byte over ${bytes(size)}; ${high.length} region${high.length === 1 ? "" : "s"} at or above ${threshold}. Sections: ${bands
        .map((b) => `${b.name} ${b.entropy.toFixed(2)}`)
        .join(", ")}.`
    : `Section entropy: ${bands.map((b) => `${b.name} ${b.entropy.toFixed(2)}`).join(", ")}.`;

  const xTicks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <section className="pkb-reveal rounded-lg border border-line bg-bg-1" aria-labelledby="entropy-title">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-line px-5 py-3">
        <h2 id="entropy-title" className="text-base font-semibold">
          Entropy
          <span className="ml-2 font-mono text-xs font-normal text-fg-muted">bits / byte</span>
        </h2>
        <dl className="tabular flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs">
          {points.length > 0 && (
            <div className="flex gap-1.5">
              <dt className="text-fg-muted">overall</dt>
              <dd className={entropy.overall >= threshold ? "text-warn" : "text-fg-0"}>{entropy.overall.toFixed(2)}</dd>
            </div>
          )}
          <div className="flex gap-1.5">
            <dt className="text-fg-muted">size</dt>
            <dd className="text-fg-0">{bytes(size)}</dd>
          </div>
          {points.length > 0 && (
            <>
              <div className="flex gap-1.5">
                <dt className="text-fg-muted">block</dt>
                <dd className="text-fg-0">{bytes(block)}</dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="text-fg-muted">≥{threshold}</dt>
                <dd className={high.length ? "text-accent-text" : "text-fg-0"}>
                  {high.length} region{high.length === 1 ? "" : "s"}
                </dd>
              </div>
            </>
          )}
        </dl>
      </header>

      <div className="px-5 pb-4 pt-4">
        <p className="sr-only">{summary}</p>
        <div className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-2">
          {/* y axis: recessive */}
          <div className="relative font-mono text-label text-fg-faint" style={{ height: H }} aria-hidden="true">
            {GRID.map((g) => (
              <span key={g} className="tabular absolute right-0 -translate-y-1/2" style={{ top: `${100 - (g / MAX) * 100}%` }}>
                {g}
              </span>
            ))}
          </div>

          <div
            ref={ref}
            role="img"
            aria-label={summary}
            tabIndex={points.length ? 0 : -1}
            onKeyDown={onKey}
            onPointerMove={(e) => pick(e.clientX)}
            onPointerLeave={() => setHover(null)}
            onBlur={() => setHover(null)}
            style={{ height: H }}
            className="pkb-contain relative cursor-crosshair touch-none select-none outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
          >
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
              <defs>
                {spans.map((s) => (
                  <clipPath key={s.key} id={`${uid}-c-${s.key}`}>
                    <rect x={x(s.start)} y={-4} width={Math.max(0.5, x(s.end - s.start))} height={H + 8} />
                  </clipPath>
                ))}
                {spans.map((s) => (
                  <linearGradient key={s.key} id={`${uid}-g-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor={s.color} stopOpacity={s.neutral ? 0.12 : 0.3} />
                    <stop offset="1" stopColor={s.color} stopOpacity="0.02" />
                  </linearGradient>
                ))}
              </defs>

              {/* section spans: a faint wash of the section colour, stronger when active */}
              {bands.map((b) => (
                <rect
                  key={b.key}
                  x={x(b.start)}
                  y={0}
                  width={Math.max(0.5, x(b.end - b.start))}
                  height={H}
                  fill={b.color}
                  style={{ opacity: activeKey === b.key ? 0.12 : 0.035, transition: "opacity var(--dur-fast) var(--ease-out)" }}
                />
              ))}

              {/* packed / encrypted zone above the threshold */}
              <rect x={0} y={0} width={W} height={y(threshold)} fill="var(--accent)" fillOpacity="0.045" />

              {GRID.map((g) => (
                <line key={g} x1={0} x2={W} y1={y(g)} y2={y(g)} stroke="var(--border)" strokeWidth="1" strokeDasharray={g === 0 ? undefined : "2 4"} vectorEffect="non-scaling-stroke" />
              ))}

              {/* section boundaries */}
              {bands.map((b) => (
                <line key={b.key} x1={x(b.start)} x2={x(b.start)} y1={0} y2={H} stroke="var(--border-strong)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
              ))}

              <line x1={0} x2={W} y1={y(threshold)} y2={y(threshold)} stroke="var(--accent)" strokeOpacity="0.8" strokeDasharray="5 4" strokeWidth="1" vectorEffect="non-scaling-stroke" />

              {points.length > 0 ? (
                spans.map((s) => (
                  <g key={s.key} clipPath={`url(#${uid}-c-${s.key})`}>
                    <path d={area} fill={`url(#${uid}-g-${s.key})`} />
                    <path
                      d={line}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={activeKey && activeKey === s.key ? 2.5 : 2}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                ))
              ) : (
                bands.map((b) => (
                  <rect
                    key={`bar-${b.key}`}
                    x={x(b.start) + 1}
                    y={y(b.entropy)}
                    width={Math.max(1, x(b.end - b.start) - 2)}
                    height={H - y(b.entropy)}
                    fill={b.color}
                    fillOpacity={activeKey === b.key ? 0.85 : 0.6}
                  />
                ))
              )}

              {/* high-entropy runs: crimson ticks along the top edge */}
              {high.map((r) => (
                <rect key={r.start} x={x(r.start)} y={0} width={Math.max(2, x(r.end - r.start))} height={4} fill="var(--accent)" />
              ))}
            </svg>

            {/* threshold label: steps aside while the tooltip sits under it */}
            <span
              hidden={Boolean(hp) && hoverLeft > 55}
              className="pointer-events-none absolute right-1 -translate-y-[calc(100%+2px)] bg-bg-1/85 px-1 font-mono text-label text-accent-text"
              style={{ top: `${100 - (threshold / MAX) * 100}%` }}
            >
              packed / encrypted ≥ {threshold}
            </span>

            {/* crosshair + tooltip */}
            {hp && (
              <>
                <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-px bg-fg-muted/70" style={{ left: `${hoverLeft}%` }} />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg-1"
                  style={{ left: `${hoverLeft}%`, top: `${100 - (Math.min(MAX, hp[1]) / MAX) * 100}%`, background: hoverColor }}
                />
                <div
                  role="status"
                  className="tabular pointer-events-none absolute top-3 z-10 w-[13.5rem] rounded-md border border-line-strong bg-bg-2 font-mono text-label shadow-[var(--float-shadow)]"
                  style={hoverLeft > 70 ? { right: `${100 - hoverLeft}%`, marginRight: 12 } : { left: `${hoverLeft}%`, marginLeft: 12 }}
                >
                  <div className="flex items-center gap-2 border-b border-line px-2.5 py-1.5">
                    <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: hoverColor }} />
                    <span className="truncate text-fg-0">{regionName(hp[0])}</span>
                    {hoverBand && <span className="ml-auto text-fg-muted">mean {hoverBand.entropy.toFixed(2)}</span>}
                  </div>
                  <div className="px-2.5 py-2">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-fg-muted">entropy</span>
                      <span className={`text-sm font-medium ${hot ? "text-accent-text" : "text-fg-0"}`}>{hp[1].toFixed(2)}</span>
                    </div>
                    {/* where this block sits on the 0–8 scale; the notch is the threshold */}
                    <div aria-hidden="true" className="relative mt-1 h-1 bg-bg-hover">
                      <span className="absolute inset-y-0 left-0" style={{ width: `${(Math.min(MAX, hp[1]) / MAX) * 100}%`, background: hot ? "var(--accent)" : hoverColor }} />
                      <span className="absolute -inset-y-0.5 w-px bg-fg-0" style={{ left: `${(threshold / MAX) * 100}%` }} />
                    </div>
                    <div className="mt-2 flex justify-between gap-3">
                      <span className="text-fg-muted">offset</span>
                      <span className="text-fg-0">
                        {hex(hp[0])}–{hex(Math.min(size, hp[0] + block))}
                      </span>
                    </div>
                    {hoverBand && (
                      <div className="flex justify-between gap-3">
                        <span className="text-fg-muted">in section</span>
                        <span className="text-fg-0">+{hex(hp[0] - hoverBand.start)}</span>
                      </div>
                    )}
                    {hot && <div className="mt-1.5 text-accent-text">at or above {threshold}: packed or encrypted</div>}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* section map: one coloured run per section, labelled where it fits */}
          <div aria-hidden="true" />
          <div className="relative mt-1.5 h-[1.375rem]" aria-hidden="true">
            {spans.map((s) => {
              const left = (s.start / size) * 100;
              const width = ((s.end - s.start) / size) * 100;
              const active = !s.neutral && activeKey === s.key;
              return (
                <div key={s.key} className="absolute inset-y-0 overflow-hidden" style={{ left: `${left}%`, width: `${width}%` }}>
                  <div
                    className="h-1"
                    style={{
                      marginLeft: s.start ? 1 : 0,
                      background: s.color,
                      opacity: s.neutral ? 0.35 : activeKey && !active ? 0.45 : 1,
                      transition: "opacity var(--dur-fast) var(--ease-out)",
                    }}
                  />
                  {!s.neutral && width > 3.5 && (
                    <span className={`mt-0.5 block truncate px-1 font-mono text-label ${active ? "text-fg-0" : "text-fg-2"}`}>{s.name}</span>
                  )}
                </div>
              );
            })}
            {/* narrow sections get their name while active, kept inside the plot edge */}
            {spans
              .filter((s) => !s.neutral && activeKey === s.key && ((s.end - s.start) / size) * 100 <= 3.5)
              .map((s) => {
                const left = (s.start / size) * 100;
                return (
                  <span
                    key={`lbl-${s.key}`}
                    className="absolute top-1.5 whitespace-nowrap bg-bg-1 px-1 font-mono text-label text-fg-0"
                    style={left > 85 ? { right: 0 } : { left: `${left}%` }}
                  >
                    {s.name}
                  </span>
                );
              })}
          </div>

          {/* x axis */}
          <div aria-hidden="true" />
          <div className="tabular relative mt-0.5 h-4 font-mono text-label text-fg-faint" aria-hidden="true">
            {xTicks.map((t) => (
              <span
                key={t}
                className="absolute top-0"
                style={t === 0 ? { left: 0 } : t === 1 ? { right: 0 } : { left: `${t * 100}%`, transform: "translateX(-50%)" }}
              >
                {hex(size * t)}
              </span>
            ))}
          </div>
        </div>

        {/* legend: every section, named in text ink; the swatch carries identity */}
        {bands.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1 border-t border-line pt-3" aria-label="Sections">
            {bands.map((b) => (
              <li key={b.key}>
                <button
                  type="button"
                  onMouseEnter={() => setFocusSec(b.key)}
                  onMouseLeave={() => setFocusSec(null)}
                  onFocus={() => setFocusSec(b.key)}
                  onBlur={() => setFocusSec(null)}
                  onClick={() => setPinned((k) => (k === b.key ? null : b.key))}
                  aria-pressed={pinned === b.key}
                  title={`Highlight ${b.name}: ${hex(b.start)}–${hex(b.end)}, ${bytes(b.size)}, mean entropy ${b.entropy.toFixed(2)}`}
                  className={`tabular flex items-center gap-2 rounded-sm border px-2 py-1 font-mono text-xs transition-colors duration-(--dur-fast) ${
                    activeKey === b.key ? "border-line-strong bg-bg-hover" : "border-transparent hover:bg-bg-hover"
                  }`}
                >
                  <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: b.color }} />
                  <span className="text-fg-0">{b.name}</span>
                  <span className="text-fg-muted">{bytes(b.size)}</span>
                  <span className={b.entropy >= threshold ? "text-accent-text" : "text-fg-1"}>{b.entropy.toFixed(2)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {!points.length && (
          <p className="mt-2 text-xs text-fg-muted">
            Section view: this report predates the file entropy profile. Re-analyse the sample for the full curve.
          </p>
        )}
      </div>
    </section>
  );
}
