/**
 * Four-blade shuriken mark (authored SVG, currentColor). Brand mark in the
 * chrome; with `spinning` it is the in-flight lift indicator (DESIGN.md ›
 * Ninja motifs). The rotation is a transform animation; reduced motion stops it.
 */
export function Shuriken({ className = "", spinning = false, title }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={`${spinning ? "pkb-spin " : ""}${className}`}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : "true"}
    >
      {title && <title>{title}</title>}
      <path
        fillRule="evenodd"
        d="M12 .8c.9 4.6 1.9 7.3 3.4 8.4L23.2 12c-4.6.9-7.3 1.9-8.4 3.4L12 23.2c-.9-4.6-1.9-7.3-3.4-8.4L.8 12c4.6-.9 7.3-1.9 8.4-3.4L12 .8Zm0 9.4a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6Z"
      />
    </svg>
  );
}
