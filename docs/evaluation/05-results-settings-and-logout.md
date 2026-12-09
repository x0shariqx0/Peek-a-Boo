# Step 5: Progress, reports, downloads, settings, admin, and logout

[Index](README.md) | [Previous: dashboard and uploads](04-dashboard-and-uploads.md) | [Next: testing and CI/CD](06-testing-cicd-and-deployment.md)

## 1. The journey

```text
Job creation returns an ID
  -> browser opens /dashboard/jobs/<id>
  -> JobDetailsPage reads the route parameter
  -> SWR fetches GET /api/jobs/<id>
  -> server checks session and ownership
  -> public job data drives status and available tabs
  -> shared EventSource receives status events
  -> SWR revalidates affected data
  -> report/artifact references become available
  -> owner reads results and downloads files
  -> user changes profile/password or revokes other sessions
  -> admin can inspect system-wide records after a role check
  -> logout revokes this session family and clears cookies
```

The backend protects every resource access. A page already being visible does not authorize all later requests automatically.

## 2. Source map

| Source | Responsibility |
| --- | --- |
| [Job workspace](../../my-app/app/dashboard/jobs/[id]/page.js) | Parameters, SWR, tabs, lazy components |
| [Job-detail API](../../my-app/app/api/jobs/[id]/route.js) | Authenticated, owner-scoped status |
| [Ownership helpers](../../my-app/lib/jobs/route-helpers.js) | `loadOwnedJob`, denial auditing |
| [Job store](../../my-app/lib/jobs/store.js) | Owner query, report persistence/read |
| [SSE route](../../my-app/app/api/jobs/stream/route.js) | Database polling and streaming events |
| [Shared SSE hook](../../my-app/lib/hooks/use-job-stream.js) | EventSource lifecycle and cache invalidation |
| [Report route](../../my-app/app/api/jobs/[id]/report/route.js) | Report JSON and download mode |
| [Artifacts tab](../../my-app/app/dashboard/jobs/[id]/_components/artifacts-tab.js) | Actual available files and download links |
| [Named download route](../../my-app/app/api/jobs/[id]/artifacts/[name]/route.js) | Allowed artifact names, ownership, streaming |
| [Artifact rules](../../my-app/lib/lift/artifacts.js) | Allowlist, limits, content types, safe names |
| [Web result storage](../../my-app/lib/jobs/lift.js) | File import, hashes, IR index and stored reads |
| [Profile API](../../my-app/app/api/account/profile/route.js) | Read and update current account |
| [Password API](../../my-app/app/api/account/password/route.js) | Verify old password, save new hash |
| [Revoke API](../../my-app/app/api/auth/revoke-sessions/route.js) | End other session families |
| [Admin page](../../my-app/app/dashboard/admin/page.js) | Server-authorized system-wide listing |
| [System page](../../my-app/app/dashboard/system/page.js) | Admin overview, including static labels |
| [Health API](../../my-app/app/api/health/route.js) | Actual database ping and restricted diagnostics |
| [Logout API](../../my-app/app/api/auth/logout/route.js) | Family revocation and cookie clearing |

## 3. Loading one job and checking ownership

`useParams()` reads `[id]` from the URL. A memoized value handles the possible array form and supplies the job ID for requests. `[id]` is a routing placeholder; the actual request uses a concrete ID.

The page calls the shared stream hook and uses SWR for `/api/jobs/${jobId}`. While triage or the optional stage is active, it requests a three-second refresh interval. It stops that interval for terminal work and can revalidate when the window regains focus.

The handler authenticates, awaits route params, then calls:

```js
findJobByIdForUser(id, user.id)
```

The database query is:

```js
collection.findOne({ id, userId })
```

Filtering on both fields is the important authorization decision. A random UUID reduces accidental guessing but is not an authorization mechanism. An attacker who learns another job's ID should still fail this query.

No session returns 401. Missing or non-owned jobs return the same public 404. `auditJobMiss()` can separately check existence to record an access-denied audit event for a real non-owned job. It rate-limits those audits to reduce log flooding and catches audit failures so they do not alter the response.

Other routes reuse `loadOwnedJob(params)`, returning either `{ user, job }` or an early error response. Some routes write equivalent checks directly. The helper's name is a useful navigation point, but absence of that helper call does not by itself imply missing authorization.

Admin listing access does not automatically grant an ownership bypass in these owner-only result endpoints.

## 4. Live progress: two different polling layers

The browser opens:

```js
new EventSource("/api/jobs/stream")
```

SSE uses a long-lived HTTP response for server-to-browser events. It is not a WebSocket, and this implementation does not use MongoDB change streams.

The stream route authenticates with `getRequestUser()`, queries the signed-in user's jobs every three seconds, compares known state, and emits named events. A simplified event looks like:

```text
event: job_update
data: {"jobs":[{"id":"example","status":"completed"}]}

```

The blank line terminates an SSE event. `TextEncoder` turns formatted strings into bytes, and a `ReadableStream` supplies them through the HTTP response. The endpoint uses an event-stream content type.

The route sends a connection event, tracks triage state transitions and optional-stage progress separately, and emits `job_update` or `lift-progress` when appropriate. It sends a keepalive comment every 15 seconds and checks family activity every 30 seconds. Revocation can therefore take time to close an already established stream; ordinary later API requests independently check identity.

Abort/cancel cleanup closes the controller and clears timers. Without cleanup, disconnected clients could leave polling work behind.

The client module shares one EventSource among subscribers in that browser module. A Set holds subscribers, and a three-second delayed close allows route transitions without immediately discarding the connection. It does not mean one connection is shared across all browser tabs or all users.

On events, `useJobStream()` calls SWR `mutate()` for the jobs list and relevant detail/status keys. This requests fresh data. It also updates hook state and can show completion/error toasts.

On stream errors, it closes the source, attempts reconnect with exponential delays capped at 15 seconds, and can attempt refresh after repeated failures. The Jobs page's conditional polling is an additional fallback.

Distinguish these layers clearly:

```text
Server -> MongoDB polling -> SSE events -> browser
Browser -> periodic GET requests through SWR -> server
```

Neither path means a browser directly subscribes to MongoDB.

## 5. Presenting reports and tabs

The workspace fetches the triage report when the job is completed and `hasReport` is true. Components read its nested analysis data and render headers, capabilities, identifications, strings, and charts. Your responsibility is mapping report data to useful interface components, handling absent fields, and showing loading/error states. The algorithms that produced those findings are outside this series.

The page loads many non-overview components using `next/dynamic` with loading placeholders. The intent is to defer feature code until it is needed and preserve layout while loading. This is different from server-side pagination of report data.

The report route's sequence is:

```text
GET /api/jobs/<id>/report
  -> authenticate and owner query
  -> require reportId
  -> getReportForJob(reportId)
  -> GridFS download stream
  -> collect bytes, decode UTF-8, parse JSON
  -> NextResponse.json(report)
```

Unlike many API responses, this endpoint returns the report JSON itself rather than wrapping it through `apiSuccess`. The client reads `reportData.stages...` accordingly.

`?download=1` adds a safe `Content-Disposition` filename so the same JSON can be saved. The current report helper collects/parses the report before returning it; do not claim every response path streams bytes without buffering.

## 6. Importing and displaying generated artifacts: web integration only

The web-side integration imports service artifacts into GridFS. `importArtifacts()` ignores names outside the allowlist and uses a transform stream to count bytes and compute SHA-256 while transferring content. It compares that hash with the advertised value when provided and deletes the just-written file on a transfer/hash failure.

This verifies transferred-byte integrity against the service metadata; it does not prove the generated program is semantically equivalent or that an input is harmless.

For the clean-IR viewer, web code decompresses the stored `clean.ll.zst`, saves textual IR, and builds a function index with byte ranges and line information in `lift_ir_index`.

[The IR route](../../my-app/app/api/jobs/[id]/ir/route.js) first calls `loadOwnedJob()` and requires an IR reference. Without `fn`, it returns the function index. With `fn`, `offset`, and `limit`, it returns selected lines for that function.

```text
Browser requests function index
  -> user selects a function
  -> browser requests function lines
  -> server reads that function's indexed byte range
  -> returns bounded line slice
  -> browser renders visible rows
```

The UI requests pages of 2,000 lines; the server clamps the requested limit to at most 5,000. Current `readIrSlice()` reads the selected function's range and then slices its lines. It does not perform a separate file read for only the exact requested line count. This is still narrower than reading the whole module for every selection.

[VirtualList](../../my-app/app/dashboard/jobs/[id]/_components/virtual-list.js) renders the visible fixed-height rows plus overscan. It uses total spacer height to preserve scrolling, offsets rendered rows, observes container size, and batches scroll state through `requestAnimationFrame`. Virtualization reduces DOM work; it is separate from reducing network transfer.

[LiftWorkspace](../../my-app/app/dashboard/jobs/[id]/_components/lift-workspace.js) tokenizes text into styled spans, supports function navigation/search, and renders IR as text nodes rather than treating it as HTML. The browser currently inspects clean IR; optional optimized IR is an artifact download.

The Harness tab displays generated facts and commands from stored build metadata. Displaying these does not mean the web executes an uploaded Windows program. Engine semantics and offline harness execution are outside your explanation scope.

## 7. Downloading an actual file

The job's Artifacts tab lists `job.lift.artifacts` and the triage report when present. Named file links use:

```text
/api/jobs/<id>/artifacts/<encoded-name>
```

The route checks the name against an allowlist, loads the owned job, finds its stored reference, opens a GridFS stream, and records `ARTIFACT_DOWNLOAD`. It converts a Node stream to a web response stream with `Readable.toWeb()`.

| Header | Why it exists |
| --- | --- |
| `Content-Type` | Describes the artifact format |
| `Content-Length` | Supplies stored size |
| `Content-Disposition` | Gives attachment disposition and a safely encoded filename |
| `X-Content-SHA256` | Exposes the stored artifact hash |
| `X-Content-Type-Options: nosniff` | Discourages interpreting content as a different type |
| `Cache-Control: private, no-store` | Requests no cache storage for this private response |

Safe filename helpers avoid placing arbitrary raw filename characters into response headers. Allowlisted artifact names also avoid exposing arbitrary server paths.

The older [generic output route](../../my-app/app/api/jobs/[id]/download/route.js) requires `outputFileId` and completed status. The live triage/artifact import paths do not normally populate that legacy field. Demonstrate actual available report/named-artifact links in the workspace. Report and generic output routes do not emit the same successful-download audit event as the named route.

## 8. Other result endpoints and listing pages

These are user-facing application contracts, even though their data originated elsewhere:

| Endpoint suffix under `/api/jobs/<id>` | Purpose |
| --- | --- |
| `/lift` GET | Public optional-stage status; can resume following active stored work |
| `/lift` DELETE | Owner requests cancellation; accepted changes can return 202 |
| `/lift/report` | Stored generated report inside a success envelope |
| `/lift/log` | First/last log portions, bounded to 2,000 lines each in the helper |
| `/lift/events?after=N` | Up to 500 events after the sequence value |
| `/lift/build` | Stored build/harness metadata |
| `/ir` | Function index or selected function lines |

The route files under [the job API directory](../../my-app/app/api/jobs/[id]) use ownership checks. Cancellation can return 409 if work is already terminal and 502 if the service call fails; request acceptance is different from completed cancellation.

[Reports](../../my-app/app/dashboard/reports/page.js) derives terminal-job rows from the jobs API. [Artifacts](../../my-app/app/dashboard/artifacts/page.js) also derives a list from job flags/state. Neither proves there is a separate HTTP API per database collection. Inspect field availability before promising a listed row has every possible output.

## 9. Profile and email changes

[The profile page](../../my-app/app/dashboard/settings/profile/page.js) reads the current account and submits a PATCH to `/api/account/profile`. The route authenticates and validates `updateProfileSchema`, then reloads the current user.

If only the name changes, it updates profile data. If the normalized email changes, the route additionally:

1. Applies the email-change attempt limit.
2. Requires `currentPassword` and verifies it.
3. Checks that the new email is not held by another user.
4. Updates the profile through `updateUserProfile()`.
5. Revokes other session families with reason `email_change`.
6. Audits the email change.
7. Issues an updated access token in the current family.

The current browser remains signed in. The refresh cookie is not replaced by this profile response. Current-user reads use database values rather than relying on stale token profile claims.

The precheck for an email conflict improves the expected response, while the unique index is the final database constraint. An unexpected race or database failure can still take the generic error path. This collection update and session revocation are not one transaction.

## 10. Password change and sign out other devices

[The password page](../../my-app/app/dashboard/settings/password/page.js) submits current password, new password, and confirmation to `PATCH /api/account/password`.

```text
Authenticate
  -> user-keyed limit: 10 attempts per ten minutes
  -> validate body and new-password confirmation
  -> find current account
  -> verify current password
  -> hashPasswordAsync(newPassword)
  -> update credentials passwordHash
  -> revokeAllUserSessions(except current family)
  -> audit and return success
```

The current family is preserved deliberately. The browser's ability to make a request alone is insufficient to change the password: the endpoint also verifies the current password.

The session security card calls `POST /api/auth/revoke-sessions` after its own UI confirmation. The route authenticates through `getRequestUser()` and revokes other families using `exceptFamilyId: user.sid`. Its `revokedCount` counts modified session records, not a precise count of physical devices. This card is a revocation action, not a full device-management inventory.

## 11. Admin and system health

`AdminPage()` calls `getSessionUser()`, redirects anonymous users to login, and redirects non-admins to the dashboard. Only after authorization does it use `Promise.all([readUsers(), listAllJobs()])` to fetch independent datasets concurrently.

`sanitizeUser()` selects profile fields for rendering and excludes the internally loaded hash. The job listing adds owner identifiers for admin context. This is role-based access control on the server, not only a hidden navigation link.

The System Health page repeats server-side admin authorization and calculates counts from users/jobs. Some service status text is static, including an outdated simulation label. Treat those labels as UI text, not measured service state or proof of current worker behavior.

The actual `/api/health` handler pings MongoDB. Anonymous callers get minimal status, and authenticated admins can receive process memory, uptime, and latency details. It does not complete an analysis test. Health probes, admin statistics, and an end-to-end job validate different things.

The Help page provides application guidance. Documentation or UI descriptions can drift; use source and observed behavior when explaining implementation.

## 12. Logout and revocation

`DashboardNav.handleLogout()` posts to `/api/auth/logout` and navigates to login in `finally`, even if that request fails.

The server tries to identify a family from the verified refresh token and its stored session; it can fall back to the verified access token's `sid`. It calls `revokeFamily(..., "logout")`, audits logout, and clears both authentication cookies using zero max-age with matching cookie options.

The signed device cookie is not the authentication session and is not cleared by `clearSessionCookies()`. It can still help choose future login-limit buckets.

Normal logout ends database-backed access as well as removing browser cookies. Revocation errors are caught and logged, and cookies are still cleared when that response reaches the browser. If the request never reaches the server or its response never reaches the browser, navigation alone cannot prove successful server revocation or cookie clearing. Avoid claiming the UI redirect guarantees those outcomes under every network failure.

## 13. API map and failure reasoning

| Action | Identity/authorization | Main data read/write |
| --- | --- | --- |
| Job status | Session + ownership | Read job |
| Progress stream | Session; only user's jobs | Repeated job reads |
| Report | Session + ownership | Read report by internal reference |
| Named artifact | Session + ownership + name allowlist | Stream GridFS file, audit download |
| Profile/password PATCH | Session + field rules; password check where required | Update account, revoke other families |
| Admin listing | Session + admin role | System-wide users/jobs |
| Logout | Verified token-derived family where available | Revoke family, clear cookies |

Do not equate 404 with authorization success: some routes deliberately use it to hide non-owned resources, while other 404s mean a result is not ready. Look at the structured error code and current stage to reason correctly.

## 14. Observation and evaluation checkpoint

Use two isolated browser sessions with disposable accounts if demonstrating ownership or revocation. Creating/changing accounts and requesting cancellation alter real state. A simple prepared demo can instead show an owned completed job, its report, a real download, Settings, and logout.

In Network, identify the long-lived stream separately from repeated short GETs. Inspect a download's content headers. Explain the exact data references connecting user, job, and file. Keep cookies, passwords, and private report data out of shared screenshots.

**Why SSE?** The relevant progress flow is server-to-browser; SSE provides named events over HTTP. Our implementation polls database state behind it.

**Why use both SSE and SWR polling?** Events trigger timely refreshes while conditional GET polling provides another update path during active work.

**Does the stream keep checking JWT expiry on every event?** It authenticates initially and periodically checks session-family activity. That is not identical to re-verifying the initial JWT on every send.

**What does virtualization improve?** DOM rendering and scrolling cost. Server-side function selection/pagination addresses a different cost: data transfer and reads.

**Can an admin download everyone's files through these routes?** The inspected owner-only routes still require ownership; the admin listing itself is a separate permission.

**Does changing a password log this browser out?** It revokes other families while preserving the current family in this implementation.

### Rehearsal answer

> The workspace reads an owner-scoped job API and subscribes to SSE. The server polls stored job state, emits changes, and the client revalidates its cached data. Reports and artifacts are accessed through independently authorized endpoints using internal GridFS references. Settings verify sensitive changes and revoke other sessions as required. Admin pages enforce the role on the server. Normal logout revokes this session family and clears the authentication cookies.
