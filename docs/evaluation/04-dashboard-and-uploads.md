# Step 4: Dashboard, job history, and uploading a file

[Index](README.md) | [Previous: login and sessions](03-login-and-sessions.md) | [Next: results and account management](05-results-settings-and-logout.md)

## 1. The complete journey

```text
Open /dashboard
  -> server layout checks session
  -> client DashboardPage uses SWR("/api/jobs", fetcher)
  -> GET /api/jobs authenticates and queries owned jobs
  -> browser computes cards and recent-job display
Open /dashboard/new-analysis
  -> fetch current user and service capabilities
  -> selectFile() reads a local header preview
  -> update form state and options
Click Analyze
  -> handleSubmit() builds FormData
  -> POST /api/jobs
  -> authenticate, rate limit, validate file and options
  -> saveInputFileForUser() writes GridFS content
  -> createJob() writes metadata
  -> audit creation
  -> start internal service integration asynchronously
  -> return 201 with public job
  -> router.push("/dashboard/jobs/<id>")
```

The analysis service is a boundary in this guide. You explain what your application sends and stores, not the algorithm inside the service.

## 2. Source map

| Source | What to inspect |
| --- | --- |
| [Dashboard layout](../../my-app/app/dashboard/layout.js) | Session gate and shared shell |
| [Navigation](../../my-app/app/dashboard/_components/dashboard-nav.js) | Links, active path, role-based groups, mobile menu |
| [Dashboard page](../../my-app/app/dashboard/page.js) | SWR request and derived counts |
| [Jobs page](../../my-app/app/dashboard/jobs/page.js) | History table, SSE subscription, polling |
| [New Analysis page](../../my-app/app/dashboard/new-analysis/page.js) | `selectFile`, `readProbe`, `handleSubmit` |
| [Header probe card](../../my-app/app/dashboard/new-analysis/_components/header-probe-card.js) | Rendering preview facts |
| [PE probe](../../my-app/lib/lift/pe-probe.js) | Byte-level header checks |
| [Jobs API](../../my-app/app/api/jobs/route.js) | `GET`, `POST`, `readOptionalText` |
| [Job store](../../my-app/lib/jobs/store.js) | `createJob`, `listJobsByUser`, `saveInputFileForUser`, `runRealAnalysis` |
| [Database helper](../../my-app/lib/database/mongodb.js) | GridFS bucket |
| [Option validation](../../my-app/lib/lift/options.js) | `parseLiftOptions`, `canonicalJson`, defaults |
| [Supplementary upload validation](../../my-app/lib/lift/uploads.js) | Hints and external-map checks |
| [Service client](../../my-app/lib/lift/engine.js) | Server-side authenticated HTTP calls |
| [Web-side integration store](../../my-app/lib/jobs/lift.js) | Quota, submission, polling, persistence |

## 3. Loading dashboard data

The protected layout authenticates server-side and passes selected identity fields to the navigation component. The client navigation uses the current pathname to highlight routes and manages a responsive menu. Showing an Admin link only for admins is useful UX; the admin page still independently authorizes access.

`DashboardPage()` calls:

```js
useSWR("/api/jobs", fetcher, {
  refreshInterval: (latest) => { /* active work: 3000, otherwise 0 */ },
  revalidateOnFocus: true,
});
```

The URL is also the SWR cache key. `fetcher` performs the HTTP request, parses JSON, handles structured errors, and can refresh a session after 401. SWR supplies `data`, `error`, and `isLoading` to drive the UI.

The jobs handler does:

```js
const user = await getSessionUser();
resumeLiftPollers();
const jobs = await listJobsByUser(user.id);
return apiSuccess({ jobs: jobs.map(toPublicJob) });
```

`listJobsByUser()` queries `{ userId }`, sorts `{ createdAt: -1 }`, and maps database documents to application records. The authenticated user ID comes from the server session, not a caller-supplied query parameter.

`toPublicJob()` selects permitted fields, converts internal file references into flags such as `hasReport`, and applies a public view to optional processing data. It avoids returning internal service IDs and GridFS references in that public job structure. Projection into safe response objects is separate from checking who may request them.

The dashboard derives totals and percentages from the returned jobs. A UI success percentage is the proportion of returned jobs marked completed; it is not measured system uptime or a benchmark of analysis accuracy.

The Jobs page displays the same underlying records in a table, subscribes to live events, and polls every three seconds while queued/processing jobs exist. Loading skeletons, error messages, and an empty-state link are separate render paths, not different database queries.

## 4. Selecting a file does not upload it yet

`selectFile()` stores the browser `File`, clears old error/probe state, checks size, and invokes `readProbe()`.

```js
probePe(await file.slice(0, 4096).arrayBuffer())
```

If the preview is recognized as PE but its headers/section table are truncated, the page retries with up to 65,536 bytes. These are local browser reads; the binary has not been sent to the server merely by selecting it.

`probePe()` uses typed bytes and a `DataView` to inspect:

- The `MZ` signature.
- The PE header offset at `0x3c` and the PE signature there.
- Machine type, optional-header magic, and DLL characteristics.
- Image base and entry-point RVA/VA.
- A bounded section-table preview and executable flags.

The `true` argument to appropriate DataView integer reads requests little-endian interpretation. `entry VA = image base + entry RVA`. These facts help users recognize the input and supported service scope. This is a lightweight probe, not a guarantee that every possible malformed PE is structurally valid throughout.

The shared probe runs in both browser and server, but the server reads the uploaded buffer independently. A renamed text file cannot become accepted solely by ending in `.exe`.

The browser accepts `.exe`/`.dll` selections and the upload handler imposes its own rules. The `accept` attribute is a picker hint, not enforcement against direct requests.

## 5. Options, role checks, and the command preview

React state holds the selected profile, entry choice, outputs, advanced settings, and supplementary files. `useMemo()` derives the options and validation results when their dependencies change; it does not replace validation on the backend.

`changedFields()` omits unchanged/default values. `parseLiftOptions()` validates the assembled object using the known schema and role/capability context. Admin diagnostic controls are conditional in the UI, and the server independently strips non-admin diagnostics before its validation.

The effective command shown on the page is a **preview** assembled from options. The browser sends structured options, not that preview string as a shell command. This distinction is useful when asked how arbitrary command input is avoided.

Hints and external-map files have separate type/content/size validation helpers. These settings are part of your web input-validation responsibility; their engine interpretation is outside your scope.

## 6. The upload request

`handleSubmit()` checks the selected file and visible validation problems, enters submitting state, then builds:

```js
const formData = new FormData();
formData.append("binary", file);
// Optional: liftOptions JSON text, hints file, externMap file
const response = await fetch("/api/jobs", {
  method: "POST",
  body: formData,
});
```

Multipart data carries file bytes and text fields together. The browser sets the multipart Content-Type including its boundary. Manually setting just `multipart/form-data` would omit the browser-generated boundary needed to parse the fields.

The server uses `await request.formData()`, while registration used a bounded JSON parser. Different body formats require different parsing.

## 7. Server validation in actual order

The handler performs these checks and transformations:

1. Resolve the user; missing identity returns 401.
2. Apply the upload limit, keyed with the authenticated user ID: 30 attempts per ten minutes. Admins bypass the limiting response here.
3. Reject a declared whole-body size above 26 MiB with 413.
4. Parse FormData and require a `binary` field with file-like behavior.
5. Trim the filename, reject over 255 characters, and require `.exe` or `.dll`.
6. Reject empty files and files above `20 * 1024 * 1024` bytes.
7. Read bytes into a Node Buffer and run `probePe()`.
8. If options were supplied, parse JSON, restrict role-sensitive fields, query capabilities, and validate the options.
9. Read and validate bounded supplementary uploads.
10. Canonicalize validated options, calculate their SHA-256, and prepare optional-stage metadata.
11. If that stage is eligible, reserve quota before persistence.

The 20 MiB binary limit and 26 MiB total request allowance serve different purposes. The latter allows supplementary inputs and multipart overhead. The explicit handler precheck uses declared content length; it is not itself a streamed byte counter like the JSON helper. Framework body buffering limits and individual parsed-file checks also participate.

An unsupported optional lifting architecture can mark that stage `rejected` while allowing triage. Do not call that a rejected entire upload when the job is still created for the supported portion.

The quota helper permits at most two optional-stage jobs in flight and twenty in a rolling 24-hour period for ordinary users. Admins are exempt. A per-process pending reservation helps simultaneous submissions see each other before the job is stored. It is not a distributed lock across multiple web replicas.

## 8. Save bytes, then save metadata

The route generates a job UUID and calls:

```js
const inputFileId = await saveInputFileForUser(
  user.id, jobId, fileName, buffer
);
```

The store obtains the GridFS `uploads` bucket and opens an upload stream with metadata including user ID, job ID, type `input`, and time. It attaches finish/error listeners, calls `uploadStream.end(buffer)`, and waits for completion before returning the file ID.

GridFS represents files using `uploads.files` metadata and `uploads.chunks` content documents. The filename is stored as a GridFS filename; this call does not use it to create an arbitrary host filesystem path.

Then `createJob()` inserts a document shaped approximately as:

```js
{
  id: "<job-uuid>",
  userId: "<owner-uuid>",
  originalFilename: "example.exe",
  fileSizeBytes: 12345,
  inputFileId: "<GridFS identifier>",
  outputFileId: null,
  reportId: null,
  status: "queued",
  error: null,
  stages: { triage: true, lift: false },
  lift: null,
  createdAt: "<ISO timestamp>",
  updatedAt: "<ISO timestamp>"
}
```

Actual database file identifiers are MongoDB values, not the placeholder strings above. The job UUID, user UUID, and GridFS file ID identify different things.

After storage, the route releases any quota reservation and logs `JOB_CREATE`, including binary SHA-256 and options hash where present. The binary hash identifies exact bytes; it is not encryption or a malware verdict.

The file upload and job insertion are not one database transaction. A failed later write can leave an unreferenced file. Do not promise automatic cleanup/reconciliation of every partial upload.

## 9. The service boundary your backend owns

For triage, `runRealAnalysis()` marks the job processing, encodes the bytes as Base64 JSON, and sends an authenticated HTTP POST to the internal `/analyze` endpoint. It uses a server-side bearer token from a secret file, not a token supplied by the browser. It checks HTTP status, bounds the response size, parses JSON, and handles request errors/timeouts.

The returned report is saved through `saveReportForJob()`, and `reportId` plus completed status are written to the job. Errors update failed status and an error message. A configured simulation branch exists, but the default Compose setting is false.

The optional job integration sends multipart data to the internal `/jobs` endpoint and records its service job ID. Web-side polling follows state and imports generated files into GridFS. You need to know this contract and its failure handling; you do not need to explain worker algorithms.

The route launches the integration without awaiting completion:

```js
runRealAnalysis(jobId, user.id, buffer, fileName).catch(console.error);
// Optional submitLiftJob(...) is also started here.
return apiSuccess({ job: toPublicJob(job) }, 201);
```

Not awaiting does not spawn a new OS process. It lets this handler return while asynchronous orchestration continues. Heavy processing is delegated to another service.

Triage orchestration runs in the web process and can be interrupted by a web restart. The optional integration has limited resume logic for stored service IDs; that does not make the entire upload/triage flow a durable queue.

## 10. The browser opens the workspace

After a successful response, the page extracts the job ID, shows a toast, and calls:

```js
router.push(`/dashboard/jobs/${jobId}`);
```

The status 201 says the job was created; later states describe processing. The new page obtains current data independently, rather than treating the creation response as the final report.

`job.status` tracks triage. `job.lift.state` tracks the optional stage. One can be completed while the other is running or failed. The UI must inspect the relevant field instead of reducing everything to a single completed flag.

## 11. Error map and observation

| Situation | Main response/behavior |
| --- | --- |
| No browser file selected | Local feedback, no request |
| No session | 401 |
| Invalid extension, PE signature, empty/oversized binary | 400 from relevant checks |
| Declared total body too large | 413 |
| Invalid options or supplementary input | 400 |
| User limit/quota exceeded | 429 |
| Persistence failure | Generic 500; partial writes may need reconciliation |
| Service fails after creation | Job stage becomes failed; original creation can already have succeeded |

In DevTools, compare selecting a file with clicking Analyze: preview reads are local; submission creates a POST. A real demo submission creates stored data. Inspect multipart field names, the returned public job, then the subsequent job-detail GET. Use the small bundled `tests/binaries/stack_args.exe` for a planned demonstration.

## 12. Evaluation checkpoint

**Why GridFS?** It supports chunked file storage/streaming, while normal job documents stay focused on searchable metadata and references.

**Why does the server check a file already checked by the browser?** Direct requests can bypass client code.

**Why return early?** Creating a job is a short interaction; processing can take longer and is followed through separate status requests.

**Can the user pick someone else's owner ID?** The route uses the authenticated session user's ID.

**Why store optionsHash?** It identifies the normalized configuration used for this request and supports tracing; it does not prove semantic correctness.

Explain the difference between local file reading, multipart upload, GridFS writing, job insertion, service calls, and later status reads. Name at least one restart limitation and one partial-write limitation.

### Rehearsal answer

> The dashboard fetches only the signed-in user's jobs and derives its display from the public response. Selecting a file runs a local header preview. Submission sends multipart data to Next.js, where the handler authenticates, validates limits and content, saves the bytes in GridFS, creates owned job metadata, and audits the request. It starts the internal service calls asynchronously and returns the created job. The browser then opens the job workspace to follow current state and results.
