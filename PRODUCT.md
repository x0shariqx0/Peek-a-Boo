# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Malware analysts and reverse engineers working at a desktop. They upload a Windows PE sample, read the static triage (PE headers, capa capabilities, Detect It Easy, interesting strings) and, for x64 samples, lift the code to LLVM IR and inspect it function by function. Sessions are long and focused; the screen is dense with addresses, hashes and code.

## Product Purpose

Peek-a-Boo turns a PE upload into two results from one submission: a static triage report and a lifted LLVM IR module produced by the pkb-lift lifter. Success means an analyst goes from upload to readable, searchable IR for the function they care about without leaving the browser, and can download every artifact (triage JSON, `clean.ll.zst`, `opt.ll`, COFF object, lift log, LIFT_REPORT) for offline work.

## Positioning

Triage and binary lifting in one self-hosted pipeline: the same job shows capa/DIE findings next to the lifted IR, with live lift progress (phases, rounds, cancel) and a function-indexed IR workspace instead of a raw text dump.

## Operating Context

- Upload on the New Analysis page: file drop, a 4 KB header probe, and the Lift card (profile, entry point, outputs, Advanced, admin-only Diagnostics, optional hints/extern-map uploads, command preview).
- Job page tabs: Overview, Triage, Lift, Artifacts, Logs. The Lift tab holds the IR workspace (function sidebar with search and flagged filter, IR viewer, details pane, status bar).
- Live updates arrive over SSE (`job_update`, `lift-progress`).
- Roles: user and admin. Admins see Diagnostics and higher limits; normal users have lift quotas (2 in flight, 20 per day).
- Light and dark themes exist; dark is the default working mode.

## Capabilities and Constraints

- Lifting is x64 (PE32+) only. x86 samples are triaged and their lift is shown as rejected.
- The backend, API request/response contracts, business logic, routing and state architecture are locked. UI work is presentation-only.
- Inputs: `.exe`/`.dll` up to 20 MB. Lift timeout default 600 s, admin maximum 1800 s.
- Lifted IR can be very large (hundreds of thousands of lines); viewers must stay virtualized and paged.

## Brand Commitments

- Product name: Peek-a-Boo (PEEK-A-BOO in the app chrome).
- The red accent is part of the identity.
- Self-hosted fonts: Albert Sans (UI) and Fira Code (code), both OFL. Ligatures stay off in code.
- Binding aesthetic (set by the user, 2026-11-24): matte sumi-ink surfaces, razor-sharp 0-2px radii, a 45-degree chamfered primary CTA, crisp 1px dividers, monospace tabular data, and surgical crimson-red accents. DESIGN.md holds the tokens.

## Evidence on Hand

- Test samples used during development: `xcpt4.exe`, `dhtest.exe` (x64) and a 32-bit CoreMark build, under `.lift-test/` (git-ignored, not product content).
- No customers, testimonials, benchmarks or usage statistics exist. The UI must not invent any.

## Product Principles

1. The data is the interface: addresses, hashes, IR and logs are shown exactly and legibly, never decorated.
2. Live state is always visible: queued, running, cancelled, failed, rejected and completed are distinct and honest about why.
3. Large outputs stay fast: nothing renders the whole IR or log at once.
4. Admin power is explicit: diagnostics and limit overrides are visibly admin-only.

## Accessibility & Inclusion

WCAG 2.2 AA: text and control contrast, full keyboard operation (including the IR workspace shortcuts), visible focus, and a `prefers-reduced-motion` fallback for every animation.
