# 🎯 FYP Defense & Viva Q&A Cheat Sheet

> **Quick-reference technical justifications for questions asked by evaluators, external examiners, and supervisors.**

---

### Q1: Why did you choose Server-Sent Events (SSE) instead of WebSockets?
**Answer**:
- **Unidirectional Nature**: In binary analysis, the client submits the file once via HTTP POST; all subsequent updates are **server-to-client** (progress states, log streams, completion status). We do not require duplex two-way communication during analysis.
- **Protocol Overhead & Complexity**: WebSockets require a protocol upgrade handshake (`101 Switching Protocols`), custom heartbeat ping/pong management, and separate stateful connection brokers that can complicate reverse proxies (like Nginx/Traefik).
- **Native Browser Resiliency**: SSE operates over standard HTTP/HTTPS, works natively over HTTP/2 multiplexing, supports automatic browser reconnection out-of-the-box (`EventSource`), and bypasses corporate firewalls that block non-HTTP protocols.

---

### Q2: Why did you implement Refresh Token Rotation (RTR) instead of a simple long-lived JWT?
**Answer**:
- **Token Interception Risk**: A static 7-day JWT cookie grants an attacker full access for a week if intercepted via XSS or network sniffing.
- **Short-Lived Access Window**: With our dual-token design, the Access Token expires in **15 minutes**. Even if stolen, the attacker has a strictly bounded exploitation window.
- **Replay Attack Detection**: Every time a refresh token is exchanged, it is revoked and replaced with a new one in MongoDB (`sessions` collection). If an attacker attempts to replay an old refresh token, the server immediately detects reuse, revokes all tokens in that session family, and forces re-authentication.

---

### Q3: Why did you choose Zod for schema validation instead of Yup or Joi?
**Answer**:
- **TypeScript & Next.js Synergy**: Zod is designed specifically for TypeScript/Modern JavaScript with static type inference.
- **Zero-Dependency & Lightweight**: Unlike Joi (which carries heavy Node dependencies and is unsuitable for client-side bundling), Zod has zero external dependencies and a tiny footprint.
- **Unified Client/Server Schemas**: Zod schemas defined in `lib/api/schemas.js` can be shared between server API route handlers and client React forms without code duplication.

---

### Q4: Why did you choose MongoDB with GridFS rather than storing files directly on disk or in Amazon S3?
**Answer**:
- **Atomic Operations with Metadata**: GridFS stores file chunks and metadata documents inside the exact same database engine, allowing us to keep job IDs, user ownership, hashes, and upload streams synchronized.
- **Container Portability**: Storing files on local disk volumes creates stateful container dependencies and permissions issues across host OSs (especially Windows vs. Linux). GridFS makes our entire database cluster portable in Docker Compose without manual volume mount synchronization.
- **Chunking Large Executables**: GridFS splits large Windows executables into 255 KB chunks automatically, preventing BSON document 16 MB limit constraints.

---

### Q5: How do your HTTP Security Headers and Content Security Policy (CSP) protect the system?
**Answer**:
- **CSP (`default-src 'self'`)**: Restricts where scripts, styles, and connections can originate. Even if an attacker injects a malicious `<script>` tag via an obfuscated binary filename, the browser will refuse to execute external payloads.
- **`X-Frame-Options: DENY`**: Completely prevents the analyst portal from being rendered inside an `<iframe>`, neutralizing clickjacking attacks.
- **`X-Content-Type-Options: nosniff`**: Prevents browsers from guessing (MIME-sniffing) the MIME type of downloaded binaries, protecting against drive-by download vulnerabilities.
- **`poweredByHeader: false`**: Strips the `X-Powered-By: Next.js` header to prevent automated scanners from fingerprinting our server technology stack.

---

### Q6: Why did you choose Node's native `node:test` runner instead of Jest or Vitest?
**Answer**:
- **Zero External Dependencies**: Node.js v18+ includes an enterprise-grade built-in test runner (`node:test` and `node:assert/strict`).
- **Performance & Cold-Start Speed**: Jest requires heavy Babel/Webpack compilation harnesses and takes several seconds to boot. Our native test suite runs all 24 tests in **under 850 milliseconds**.
- **Deterministic CI Execution**: Eliminates version conflicts and peer dependency warnings with React 19 in CI pipelines.

---

### Q7: Why use `useSyncExternalStore` for the Theme Provider instead of standard `useEffect`?
**Answer**:
- In React 19 and concurrent React, calling `setState` synchronously inside `useEffect` on mount triggers the `react-hooks/set-state-in-effect` lint error and causes cascading re-renders.
- `useSyncExternalStore` provides a synchronous contract between external storage (`localStorage` / media queries) and React rendering, returning a server snapshot during SSR and a client snapshot after hydration with zero re-rendering flicker.

---

### Q8: What happens if the Python analysis engine is down when a user uploads a binary?
**Answer**:
- **Resilient Fallback**: In `lib/jobs/store.js`, if the analysis engine cannot be reached (`ENOTFOUND` or `ECONNREFUSED`), the web app catches the network error gracefully, marks the job with a descriptive error message in MongoDB, and displays a user-friendly alert rather than crashing.
- **Simulation Mode**: We also implemented an optional `JOB_SIMULATION_ENABLED=true` fallback mode that calculates real MD5/SHA256 checksums and emits realistic CAPA/DIE reports for demonstration purposes when offline.

