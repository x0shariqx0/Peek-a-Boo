"use client";

import { useState } from "react";

/**
 * Hover-revealed copy control. The row it sits in carries `group`; the button
 * shows on row hover and on keyboard focus (always on touch screens, which
 * have no hover), and confirms with "Copied".
 */
export function CopyButton({ value, label }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1200);
        } catch {
          /* clipboard blocked: nothing to do */
        }
      }}
      className="pkb-press min-h-6 w-12 shrink-0 rounded-sm py-0.5 text-center text-label text-fg-muted opacity-0 hover:bg-bg-hover hover:text-fg-0 focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
      aria-label={`Copy ${label || value}`}
    >
      <span key={copied ? "y" : "n"} className={`inline-block ${copied ? "pkb-morph text-ok" : ""}`}>
        {copied ? "Copied" : "Copy"}
      </span>
    </button>
  );
}
