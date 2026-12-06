/**
 * The pkb-lift mark: a shuriken blade under three bars of lifted IR
 * (docs/brand/pkb-lift-mark-*.svg). The top bar takes the accent and the rest
 * takes currentColor, so the same component is right in both themes: the
 * accent token is #be123c in light and #e11d48 in dark, and the ink is fg-0,
 * exactly the colours of the two supplied files.
 */
export function PkbMark({ className = "", title }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : "true"}
    >
      {title && <title>{title}</title>}
      <path className="fill-accent" d="M36 8h24v8H36z" />
      <path fill="currentColor" d="M36 20h24v6H36zm0 10h16v6H36z" />
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M19 23c1.26 6.44 2.66 10.22 4.76 11.76L34.68 38.8c-6.44 1.26-10.22 2.66-11.76 4.76L19 54.4c-1.26-6.44-2.66-10.22-4.76-11.76L3.32 38.8c6.44-1.26 10.22-2.66 11.76-4.76L19 23zm0 13.16a2.52 2.52 0 1 0 0 5.04 2.52 2.52 0 0 0 0-5.04z"
      />
    </svg>
  );
}
