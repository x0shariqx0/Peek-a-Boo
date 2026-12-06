import Link from "next/link";
import { PkbMark } from "@/ui/pkb-mark";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { REFRESH_COOKIE_NAME } from "@/lib/auth/index";
import { getSessionUser } from "@/lib/session/index";

// Icons
const ShieldIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
);
const TerminalIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>
);
const LayersIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
);

export default async function LandingPage() {
  const cookieStore = await cookies();
  const user = await getSessionUser();

  // Auto-redirect logged in users to the dashboard (an expired access token
  // with a refresh token is renewed there).
  if (user || cookieStore.get(REFRESH_COOKIE_NAME)?.value) {
    redirect("/dashboard");
  }

  return (
    <div className="pkb-canvas relative flex min-h-screen flex-col overflow-x-hidden bg-bg-0 font-sans text-fg-0">

      {/* Navbar: the same lockup as the app shell. One crimson action per screen,
          so the nav's register link is quiet and the hero carries the CTA. */}
      <nav className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between gap-4 border-b border-line px-6 py-5">
        <div className="pkb-mark flex shrink-0 items-center gap-2 whitespace-nowrap text-lg font-bold uppercase tracking-[0.04em]">
          <PkbMark className="h-7 w-7 text-fg-0" />
          <span>
            <span className="text-accent-text">Peek</span>-a-Boo
          </span>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <Link href="/login" className="hidden min-h-10 items-center whitespace-nowrap rounded-md px-3 text-sm font-medium text-fg-2 sm:inline-flex transition-colors duration-(--dur-fast) hover:text-fg-0">
            Sign In
          </Link>
          <Link href="/register" className="pkb-press inline-flex min-h-10 items-center whitespace-nowrap rounded-md border border-line-strong bg-bg-1 px-4 text-sm font-medium text-fg-0 hover:bg-bg-hover">
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero: the claim on the left, the product itself on the right. */}
      <main className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 items-center gap-12 px-6 pb-20 pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16 lg:pb-28 lg:pt-24">
        <div className="pkb-hero-copy max-w-xl">
          <h1 className="mb-6 text-4xl font-bold leading-[1.08] tracking-[-0.03em] sm:text-5xl md:text-6xl">
            Uncover the Secrets of <br />
            <span>Any Executable</span>
          </h1>

          <p className="mb-10 max-w-[34rem] text-lg leading-relaxed text-fg-2">
            The ultimate PE analysis dashboard. Upload binaries, extract headers, identify capabilities with CAPA, and detect packers using Detect It Easy.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/register" className="pkb-press pkb-blade inline-flex items-center justify-center gap-2 rounded-md bg-accent px-6 py-3 text-base font-semibold text-white hover:bg-accent-press">
              Start Analyzing Now
            </Link>
            <Link href="/login" className="pkb-press inline-flex items-center justify-center rounded-md border border-line-strong bg-bg-1 px-6 py-3 text-base font-semibold text-fg-0 hover:bg-bg-hover">
              Sign In
            </Link>
          </div>
        </div>

        <ProductSpecimen />
      </main>

      {/* Features: one instrument panel on a hairline ground, not three floating cards. */}
      <section className="relative z-10 mx-auto w-full max-w-7xl border-t border-line px-6 py-20 lg:py-24">
        <div className="mb-10 max-w-2xl">
          <h2 className="mb-3 text-3xl font-bold tracking-[-0.02em]">Deep Insights at Your Fingertips</h2>
          <p className="text-fg-2">Everything you need to dissect and understand portable executables.</p>
        </div>

        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-3">
          {[
            [ShieldIcon, "CAPA Capabilities", "Identify suspicious program behaviors and mapped capabilities derived from the Mandiant CAPA framework in real-time."],
            [LayersIcon, "Detect It Easy", "Automatically determine the compiler, linker, and packers used to build the binary using DIE integration."],
            [TerminalIcon, "PE Headers & Strings", "Extract and analyze section headers, imported/exported functions, and embedded strings instantly."],
          ].map(([Icon, title, text]) => (
            <div key={title} className="bg-bg-1 p-6 lg:p-7">
              <h3 className="mb-2 flex items-center gap-2.5 text-lg font-semibold">
                <span className="text-fg-muted [&_svg]:h-5 [&_svg]:w-5 [&_svg]:stroke-[1.5]"><Icon /></span>
                {title}
              </h3>
              <p className="max-w-prose text-sm leading-relaxed text-fg-2">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer. The three names are plain text (they never linked anywhere), so
          they no longer pretend to be links with a pointer and hover colour. */}
      <footer className="relative z-10 mt-auto border-t border-line bg-bg-0 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 text-xs text-fg-muted md:flex-row">
          <p>© {new Date().getFullYear()} Peek-a-Boo. All rights reserved.</p>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 whitespace-nowrap">
            <span>Privacy Policy</span>
            <span>Terms of Service</span>
            <span>Documentation</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ── Product specimen ─────────────────────────────────────────────────────────
   A static picture of the real job page (lift summary and the IR viewer), set
   in the app's own tokens. Decorative: the label describes it, its text is not
   read out. The IR is lines 583-591 of the clean.ll that the lifter produced
   for the engine's edge_variadic_mingw.exe test fixture, verbatim. */
const IR = [
  [["kw", "define"], ["", " "], ["kw", "dso_local"], ["", " win64cc "], ["ty", "i64"], ["", " "], ["gl", "@sub_1400014f0_native"], ["", "("], ["ty", "i64"], ["", " "], ["lc", "%arg0"], ["", ", "], ["ty", "i64"], ["", " "], ["lc", "%arg1"], ["", ") "], ["cm", "#11"], ["", " {"]],
  [["lb", "entry:"]],
  [["", "  "], ["lc", "%seh.node.i.i"], ["", " = "], ["kw", "alloca"], ["", " ["], ["nu", "3"], ["", " x "], ["ty", "i64"], ["", "], "], ["kw", "align"], ["", " "], ["nu", "8"]],
  [["", "  "], ["lc", "%native_stack.shrunk.i"], ["", " = "], ["kw", "alloca"], ["", " ["], ["nu", "96"], ["", " x "], ["ty", "i8"], ["", "], "], ["kw", "align"], ["", " "], ["nu", "16"], ["", ", "], ["cm", "!pkb.native_stack.entry_sp"], ["", " "], ["cm", "!21"]],
  [["", "  "], ["lc", "%0"], ["", " = "], ["kw", "getelementptr"], ["", " "], ["kw", "inbounds"], ["", " "], ["kw", "nuw"], ["", " "], ["ty", "i8"], ["", ", "], ["ty", "ptr"], ["", " "], ["lc", "%native_stack.shrunk.i"], ["", ", "], ["ty", "i64"], ["", " "], ["nu", "56"]],
  [["", "  "], ["lc", "%1"], ["", " = "], ["kw", "ptrtoint"], ["", " "], ["ty", "ptr"], ["", " "], ["lc", "%0"], ["", " "], ["kw", "to"], ["", " "], ["ty", "i64"]],
  [["", "  "], ["kw", "call"], ["", " "], ["ty", "void"], ["", " "], ["gl", "@llvm.lifetime.start.p0"], ["", "("], ["ty", "i64"], ["", " "], ["nu", "24"], ["", ", "], ["ty", "ptr"], ["", " "], ["kw", "nonnull"], ["", " "], ["lc", "%seh.node.i.i"], ["", ")"]],
  [["", "  "], ["lc", "%2"], ["", " = "], ["kw", "add"], ["", " "], ["ty", "i64"], ["", " "], ["lc", "%1"], ["", ", "], ["nu", "-40"]],
  [["", "  "], ["lc", "%.pre.i.i"], ["", " = "], ["kw", "call"], ["", " "], ["kw", "align"], ["", " "], ["nu", "16"], ["", " "], ["ty", "ptr"], ["", " "], ["gl", "@llvm.threadlocal.address.p0"], ["", "("], ["ty", "ptr"], ["", " "], ["kw", "align"], ["", " "], ["nu", "16"], ["", " "], ["gl", "@__pkb_seh_context"], ["", ")"]],
];
const TOK = { kw: "text-tok-keyword", ty: "text-tok-type", gl: "text-tok-global", lc: "text-tok-local", nu: "text-tok-number", cm: "text-tok-comment", lb: "text-tok-label", "": "text-fg-1" };

function ProductSpecimen() {
  return (
    <figure
      role="img"
      aria-label="A Peek-a-Boo job: the lift summary and the lifted LLVM IR of one function"
      className="pkb-hero-specimen min-w-0 overflow-hidden rounded-lg border border-line-strong bg-bg-1 text-left"
    >
      <div aria-hidden="true">
        {/* Job header and tabs */}
        <div className="flex items-baseline justify-between gap-4 border-b border-line px-4 pb-0 pt-3">
          <div className="min-w-0">
            <p className="truncate font-mono text-sm font-semibold text-fg-0">edge_variadic_mingw.exe</p>
            <div className="mt-2 flex gap-4 text-dense text-fg-muted">
              <span className="pb-2">Triage</span>
              <span className="relative pb-2 font-semibold text-fg-0">
                Lift
                <span className="pkb-specimen-blade absolute inset-x-0 bottom-0 h-0.5" />
              </span>
              <span className="pb-2">Harness</span>
              <span className="hidden pb-2 sm:inline">Artifacts</span>
            </div>
          </div>
          <span className="tabular shrink-0 rounded-sm bg-ok/15 px-1.5 py-px font-mono text-micro uppercase text-ok">completed</span>
        </div>

        {/* Lift summary */}
        <div className="tabular flex flex-wrap gap-x-5 gap-y-1 border-b border-line bg-bg-2 px-4 py-2 font-mono text-label">
          <span><span className="text-fg-muted">root </span>0x1400014f0</span>
          <span><span className="text-fg-muted">profile </span>standard</span>
          <span className="hidden sm:inline"><span className="text-fg-muted">time </span>13.3s</span>
        </div>
        <dl className="grid grid-cols-2 gap-px border-b border-line bg-line sm:grid-cols-4">
          {[["functions", "113", "text-fg-0"], ["ret by vote", "9", "text-fg-0"], ["unresolved indirect", "17", "text-warn"], ["guessed arity", "13", "text-warn"]].map(([k, v, tone]) => (
            <div key={k} className="bg-bg-1 px-3 py-2">
              <dt className="truncate text-label text-fg-muted">{k}</dt>
              <dd className={`tabular mt-0.5 font-mono text-sm ${tone}`}>{v}</dd>
            </div>
          ))}
        </dl>

        {/* IR viewer */}
        <div className="flex items-center gap-2 border-b border-line bg-bg-2 px-4 py-1.5 font-mono text-label text-fg-muted">
          <span className="text-tok-global">@sub_1400014f0_native</span>
          <span className="ml-auto">7 blocks</span>
        </div>
        <pre className="code-view pkb-specimen-code overflow-hidden bg-bg-1 py-2 text-dense leading-relaxed">
          {IR.map((line, n) => (
            <div key={n} className={`flex whitespace-pre ${n === 6 ? "bg-accent-weak" : ""}`}>
              <span className="tabular w-12 shrink-0 select-none pr-3 text-right text-fg-faint">{583 + n}</span>
              <span>
                {line.map(([t, text], j) => (
                  <span key={j} className={TOK[t]}>{text}</span>
                ))}
              </span>
            </div>
          ))}
        </pre>
      </div>
    </figure>
  );
}
