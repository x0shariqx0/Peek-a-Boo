import { headers } from "next/headers";
import localFont from "next/font/local";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

// Self-hosted (CSP font-src 'self'); see app/fonts/LICENSES.md.
// Albert Sans variable (100–900), latin subset; DESIGN.md › Typography.
const uiFont = localFont({
  src: [{ path: "./fonts/albert-sans/albert-sans-latin.woff2", weight: "100 900", style: "normal" }],
  variable: "--font-ui",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

// Fira Code is split per weight (.design-pass/tools/split-fonts.sh, all OpenType
// features kept, so ligatures still work): a "core" file with Latin,
// punctuation, arrows and box drawing, which is preloaded, and a "rest" file
// that the browser fetches only when a page shows one of its characters.
// (next/font options must be literals, so the ranges are written inline.)

const codeFont = localFont({
  src: [
    { path: "./fonts/fira-code/FiraCode-Regular-core.woff2", weight: "400", style: "normal" },
    { path: "./fonts/fira-code/FiraCode-Medium-core.woff2", weight: "500", style: "normal" },
    { path: "./fonts/fira-code/FiraCode-SemiBold-core.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-code",
  display: "swap",
  // No metric-matched Arial fallback: it would sit ahead of the "rest" file in
  // the stack and catch Greek or Cyrillic in a proportional face. While the
  // preloaded core loads, ui-monospace stands in instead.
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+2000-206F,U+20AC,U+2122,U+2190-21FF,U+2212,U+2215,U+2500-259F,U+25A0-25FF,U+FEFF,U+FFFD" }],
});

const codeFontRest = localFont({
  src: [
    { path: "./fonts/fira-code/FiraCode-Regular-rest.woff2", weight: "400", style: "normal" },
    { path: "./fonts/fira-code/FiraCode-Medium-rest.woff2", weight: "500", style: "normal" },
    { path: "./fonts/fira-code/FiraCode-SemiBold-rest.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-code-rest",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0100-017E,U+0192,U+01FC-01FF,U+0218-021B,U+0237,U+02B9-02DD,U+0302-0314,U+0326-0345,U+0370-0479,U+048A-052F,U+1405-140A,U+1E80-1E85,U+1E9E,U+1EF2-1FFE,U+2070-208E,U+20AF-20BD,U+2102-212E,U+2153-215F,U+218A-218B,U+2200-224B,U+2260-2265,U+2282-228B,U+229C-22AF,U+2300-232B,U+2387-23AD,U+23CE-23CF,U+2400-2426,U+2610-2642,U+2660-266B,U+2713,U+2770-2771,U+27A1,U+27E8-27FF,U+2B05-2B07,U+2E3A-2E3B,U+300C-300D,U+E000-E003,U+E0A0-E0B3,U+EE00-EE0B,U+FF62-FF63,U+1D539,U+1F10D-1F10F,U+1F16D-1F16F,U+1F1AD,U+1F310" }],
});

// Each route names itself (WCAG 2.4.2); the brand follows the page name.
export const metadata = {
  title: { default: "PEEK-A-BOO", template: "%s · PEEK-A-BOO" },
  description: "Static binary lifting tool",
};

// Inline script to prevent theme flash (FOUC) before hydration
const themeInitScript = `
  (function() {
    try {
      var stored = localStorage.getItem('peekaboo-theme');
      var theme = stored || 'dark';
      var resolved = theme;
      if (theme === 'system') {
        resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      if (resolved === 'dark') {
        document.documentElement.classList.add('dark');
        document.documentElement.classList.remove('light');
      } else {
        document.documentElement.classList.add('light');
        document.documentElement.classList.remove('dark');
      }
    } catch (e) {}
  })();
`;

export default async function RootLayout({ children }) {
  // Nonce from proxy.js (D8): the only inline script allowed on the page.
  const nonce = (await headers()).get("x-nonce") || undefined;
  return (
    <html lang="en" suppressHydrationWarning className={`dark ${uiFont.variable} ${codeFont.variable} ${codeFontRest.variable}`}>
      <head>
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="antialiased">
        <ThemeProvider defaultTheme="dark">
          {children}
          {/* Bottom-right: toasts never cover page headers, back links or the narrow-screen menu. */}
          <Toaster position="bottom-right" closeButton={false} />
        </ThemeProvider>
      </body>
    </html>
  );
}
