# Step 1: From starting the application to opening the website

[Study index](README.md)

## What you should understand by the end

You should be able to explain this flow, point to its code, and distinguish setup from ordinary page requests:

```text
docker compose up -d
  -> resolve configuration, networks, volumes, and images
  -> init-secrets completes successfully
  -> MongoDB starts and becomes healthy
  -> web startup command loads secrets
  -> node server.js starts Next.js
  -> browser requests http://localhost:3000/
  -> matching proxy logic prepares request/response headers
  -> Next.js renders the route within the root layout
  -> browser receives HTML, styles, and client JavaScript
  -> client components become interactive
  -> user follows a link to /register
```

This is the dependency path for the web application. Other Compose services can start concurrently when their own dependencies allow it. The root layout and page are a rendering tree, not a promise that their functions always execute in a strict sequential order.

## 1. First understand what runs where

| Part | Runs where | Responsibility |
| --- | --- | --- |
| React interface | Initial rendering can happen on the server; interactive client code runs in the browser | Forms, navigation, theme, loading states, and result presentation |
| Next.js application | Node.js in the web container | Route rendering, API handlers, authentication, database access, and service coordination |
| MongoDB | Its own container | Application documents and GridFS file storage |
| Analysis service | Separate internal container | A service the web backend calls; internals excluded here |
| Docker Compose | Controls the local stack | Service configuration, networking, storage, and startup dependencies |

React is the UI library. Next.js supplies application structure, routing, rendering, and server APIs. Node.js is the JavaScript runtime running the Next.js server. They do not represent three separate web containers.

On the host, `localhost` means your computer. Inside the web container, `localhost` means that container. This is why the web connects to `mongodb:27017`, rather than trying to find MongoDB at its own `localhost`.

## 2. Starting Compose: what the command means

Open [docker-compose.yml](../../docker-compose.yml).

From the repository root:

```powershell
docker compose up -d
```

`up` creates or starts the configured services. `-d` detaches the terminal while containers continue running. Missing buildable images can be built; existing images are not automatically rebuilt just because source code changed. To request a rebuild:

```powershell
docker compose up -d --build
```

The important vocabulary:

| Term | Concrete meaning here |
| --- | --- |
| Image | Packaged filesystem and runtime configuration used to create a container |
| Container | An instance running from an image |
| Build context | Directory whose files Docker may use during a build |
| Port mapping | Host port forwarded to a container port |
| Named volume | Docker-managed storage that survives ordinary container replacement |
| Bind mount | A host file/directory made available inside a container |
| Environment variable | Configuration available to a running process |
| Health check | A repeated command used to assess a particular readiness or liveness condition |

For the web service:

```yaml
build:
  context: ./my-app
image: peekaboo-web
ports:
  - "3000:3000"
```

The build context is `my-app`; the Dockerfile in that directory builds the image. The port mapping is `host:container`. A browser request to your host's port 3000 reaches port 3000 in the web container.

The `EXPOSE 3000` instruction in a Dockerfile documents a listening port; the Compose `ports` mapping publishes it to the host.

## 3. How the web image is built

Open [my-app/Dockerfile](../../my-app/Dockerfile) and [package.json](../../my-app/package.json).

The file uses Node 22 slim images and three build stages.

### Stage A: dependencies

```dockerfile
FROM node:${NODE_VERSION} AS dependencies
WORKDIR /app
```

The manifest and available lockfiles are copied first. In this repository, the package-lock path leads to:

```sh
npm ci --include=dev --no-audit --no-fund --prefer-offline
```

`npm ci` installs using the lockfile. Development dependencies are needed here because building and related tooling may require them. The download cache mount and retry settings help repeated builds reuse downloaded packages.

Copying manifests before the application source also lets Docker reuse a dependency layer when application code changes but dependency files do not.

### Stage B: builder

The builder copies installed dependencies and the source, sets production mode, and runs the build script:

```json
"build": "next build"
```

Next.js compiles the application into production output. This is preparation of the application; it does not mean users are currently being served.

In [next.config.mjs](../../my-app/next.config.mjs):

```js
output: "standalone"
```

This requests the standalone server output copied into the runtime image.

### Stage C: runner

The runner receives `public`, `.next/standalone`, and `.next/static`, with ownership assigned to the `node` user. It sets:

```dockerfile
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
USER node
CMD ["node", "server.js"]
```

`0.0.0.0` makes the server listen on the container's network interfaces. The final application runs as the non-root `node` user. Its runtime filesystem does not need all the build-stage source and tooling.

Compose supplies a different startup command for this image so that it can load secrets first. That command still ends by running `node server.js`.

## 4. Why secrets initialize before the application

Open [scripts/init-secrets.sh](../../scripts/init-secrets.sh).

Compose mounts the script into a one-shot `init-secrets` container and gives it the secret volumes. Although the image is `mongo:7`, this service's entrypoint is the shell script: it is not a second database server.

The script's `put()` function follows this decision tree:

```text
Explicit value supplied through configuration?
  yes -> write that value
  no  -> existing nonempty secret file?
           yes -> preserve it
           no  -> generate random bytes and write a new secret
```

The configuration syntax:

```yaml
JWT_SECRET: ${JWT_SECRET:-}
```

means Compose substitutes a configured value, or an empty default. For these expressions, Compose can obtain values from its environment and `.env` configuration. This is different from the browser reading a file.

The generated files include:

| File inside the secret volume | Use |
| --- | --- |
| `/run/pkb/jwt_secret` | Sign and verify application tokens |
| `/run/pkb/admin_password` | Initial application-admin password |
| `/run/pkb/mongo_password` | MongoDB bootstrap account password |
| `/run/pkb-engine/engine_token` | Authenticate internal service calls |

`umask 077`, followed by explicit ownership and permission changes, controls access. The files have different permissions because different container users need to read them; do not describe every file as owner-only. For example, the engine token is configured as readable by both required services through its mounted volume.

The script uses a temporary file and `mv` when writing a value. Its `put()` return code indicates whether a new random value was generated; a nonzero return here is not always a failed write. The `|| true` calls accommodate that behavior, while `set -eu` still helps stop unexpected script failures.

When a fresh random admin password is generated, the script prints initial sign-in information. Do not show those secret-bearing logs during a public walkthrough.

### Persistence is different from database credential migration

Preserving the volumes preserves generated secrets. However, changing a configured MongoDB password does not automatically change the password inside an already initialized MongoDB database. Initialization and later password rotation are different operations.

Also distinguish the MongoDB account from an application admin: the former authenticates database connections; the latter signs into the website.

## 5. MongoDB starts and initializes its data

In Compose, MongoDB waits for successful secret initialization:

```yaml
depends_on:
  init-secrets:
    condition: service_completed_successfully
```

Its mounts include:

```yaml
- mongodb-data:/data/db
- ./database/init:/docker-entrypoint-initdb.d:ro
- pkb-secrets:/run/pkb:ro
```

`mongodb-data` holds persistent database files. The bind mount makes initialization scripts available to the Mongo image. `:ro` means read-only inside that container.

Open [database/init/01-init.js](../../database/init/01-init.js).

The Mongo image runs initialization scripts when setting up a fresh database data directory. This script is not a per-login or per-request hook, and it does not rerun merely because the container restarts with existing data.

```js
db = db.getSiblingDB("peekaboo");
```

selects the application database explicitly. The script then creates `users`, `credentials`, `jobs`, `artifacts`, and `reports` collections and their initial indexes.

Important configuration detail: this script hardcodes `peekaboo`, while the web database name can be configured. The default configuration agrees. A custom database name needs corresponding initialization planning; changing one variable does not rewrite this script.

### What an index does

```js
db.users.createIndex(
  { email: 1 },
  { unique: true, name: "uniq_user_email" }
);
```

`1` specifies ascending index order. `unique: true` enforces uniqueness. `name` is the index identifier. Registration later normalizes emails to lowercase, so the stored form and unique constraint work together.

A compound index:

```js
{ userId: 1, createdAt: -1 }
```

supports the access pattern of selecting a user's jobs and ordering them newest first. Indexes speed suitable reads and can enforce constraints, but they also require storage and maintenance on writes.

Profiles go in `users`; password hashes go in `credentials`, linked through `userId`. No application-admin document is created by `01-init.js`. The user-store library ensures that account later when a relevant user operation first invokes its initialization logic.

Collection declarations also do not prove that every current report uses the `reports` collection. The live web job flow stores report content in GridFS and references it from the job. We will trace that in later steps.

## 6. MongoDB becomes healthy and the web server starts

The MongoDB health command evaluates:

```js
db.adminCommand('ping').ok
```

Compose checks at ten-second intervals, with a five-second timeout and ten retries configured. The web dependency requires `service_healthy`, not just a running database container.

This ping establishes that MongoDB responds. It does not prove every application query or credential is correct; an application-level database check adds that evidence later.

The web startup shell then loads secrets:

```yaml
export JWT_SECRET="$$(cat /run/pkb/jwt_secret)"
export DEFAULT_ADMIN_PASSWORD="$$(cat /run/pkb/admin_password)"
```

The double dollar sign escapes Compose interpolation so the container's shell sees the command substitution. `cat` reads the file, and `export` makes its value available to the Node process.

It also assembles `MONGODB_URI` from the configured database account, secret password, service hostname, and database name. `authSource=admin` identifies where the bootstrap database account authenticates; it does not make the application store all its data in the `admin` database.

Finally:

```sh
exec node server.js
```

`exec` replaces the shell with the Node server process, so container lifecycle signals reach the application directly.

The web has no engine-health prerequisite in its `depends_on` block. A working landing page or login does not establish that every downstream processing service is ready.

## 7. Networking, persistent storage, and runtime restrictions

The web joins `frontend` and `backend`; MongoDB joins the internal `backend` network. MongoDB has no host `ports` mapping in the base configuration.

```text
Browser -> host:3000 -> web:3000
                          |
                          +-> mongodb:27017 through backend network
```

The browser can reach the published web server. It does not receive a MongoDB URI or make database-driver calls. Docker service discovery makes `mongodb` usable by the web process on their shared network.

`internal: true` isolates the backend network from external connectivity through that network. The web also joins the frontend network. This network configuration is not encryption; local HTTP port 3000 is still HTTP. Production HTTPS belongs to Step 6.

The web's read-only root filesystem is paired with writable temporary mounts for `/tmp` and the Next.js cache. It drops Linux capabilities, prevents gaining new privileges, and limits process count. These restrictions reduce what a compromised process can do; they do not validate user input or replace API authorization.

The normal stop command preserves named data volumes:

```powershell
docker compose down
```

Removing volumes is a different operation and can remove stored accounts and files. It is not necessary for studying this step.

## 8. When the web actually connects to MongoDB

Open [my-app/lib/database/mongodb.js](../../my-app/lib/database/mongodb.js).

Starting Node does not by itself mean every database helper has run. The code connects lazily when something requests the database. A health probe may trigger this before a person opens the site.

The chain is:

```text
getCollection(name) or health route's getDb()
  -> getDb()
      -> getMongoClient()
          -> resolveMongoUri()
          -> new MongoClient(uri, options)
          -> client.connect()
      -> client.db(databaseName)
      -> ensureIndexes(db)
      -> cache and return database handle
```

The cache lives on `globalThis` within this server process and tracks the client, database handle, GridFS bucket, connection promise, and index promise. Concurrent callers can await the same connection operation. Later callers reuse the client and its connection pool.

An `await` here waits within the asynchronous function; it does not freeze every request handled by Node.

`ensureIndexes()` creates application indexes, including session and audit indexes absent from the first-start script. Those are two different layers: fresh database initialization and application-time index assurance. This module does not recreate every index in `01-init.js`; it is not a complete database migration system.

`getGridFSBucket()` constructs and caches a bucket named `uploads`. It is a helper for storing chunked files in MongoDB, not a folder in the web container. We will use it during the upload step.

## 9. Your first browser request

Typing `http://localhost:3000/` makes an HTTP page request. The address contains the scheme `http`, host `localhost`, port `3000`, and path `/`.

Next.js maps file locations under `app` to routes:

| Source | URL or role |
| --- | --- |
| `app/page.js` | `/` |
| `app/register/page.js` | `/register` |
| `app/login/page.js` | `/login` |
| `app/dashboard/jobs/[id]/page.js` | A job route with a dynamic ID |
| `app/api/auth/register/route.js` | `/api/auth/register` HTTP handlers |
| `app/layout.js` | Shared root layout |

A `route.js` exports functions such as `POST` or `GET` to handle HTTP methods. It is not a visual page component. Importing a helper from `lib` is a JavaScript module operation, not another HTTP request.

The `@/` import prefix is mapped to the `my-app` root by [jsconfig.json](../../my-app/jsconfig.json). For example, `@/lib/session/index` refers to the session library under `my-app/lib`.

## 10. Walk through proxy.js in order

Open [my-app/proxy.js](../../my-app/proxy.js). Think of it as request interception logic before the matching page or route handler continues. It is separate from the production Caddy reverse proxy discussed later.

### A. The matcher decides which requests enter

The configuration includes `/api/:path*` and a page pattern. The page pattern excludes framework static/image paths and `favicon.ico`, with conditions to skip common prefetch requests. Do not claim the proxy performs identical work on every asset request.

### B. API requests take the API branch

```js
if (request.nextUrl.pathname.startsWith("/api/")) {
  return apiProxy(request);
}
```

The safe-method set is:

```js
new Set(["GET", "HEAD", "OPTIONS"])
```

Other methods, such as `POST` and `PATCH`, are checked by `isSameOriginRequest()`. If that check fails, the proxy returns JSON with HTTP `403` and code `CROSS_ORIGIN`. The API handler does not continue.

When an `Origin` header exists, the implementation parses its URL and compares its **host, including any port**, against the request `Host` and first forwarded host value. Despite the helper's name, this is not a complete scheme-and-host-and-port comparison: the code compares `.host`. Correct proxy/header handling remains part of deployment configuration.

Without `Origin`, it considers `Sec-Fetch-Site`; absent browser-origin metadata can pass. That makes this a browser request protection layer, not proof of identity. Non-browser clients can send headers too. API authentication and ownership checks are still required.

If allowed:

```js
return NextResponse.next();
```

This means continue to the next stage. It does not create a new browser request or directly invoke registration itself.

### C. Page requests receive a nonce and CSP

```js
const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
```

This creates a fresh per-request nonce, an unpredictable value used to mark permitted scripts. It is not a user session token.

The code assembles a Content Security Policy, which the browser enforces. Key directives include:

| Directive | Purpose |
| --- | --- |
| `default-src 'self'` | Default resource policy uses the same origin |
| `script-src ... 'nonce-...' 'strict-dynamic'` | Authorizes scripts with the nonce and loading through trusted scripts in supporting browsers |
| `style-src 'self' 'unsafe-inline'` | Allows same-origin CSS and inline styles |
| `connect-src 'self'` | Restricts browser fetch/stream connections to the same origin |
| `object-src 'none'` | Disallows embedded object resources |
| `base-uri 'self'` | Restricts document base URLs |
| `form-action 'self'` | Restricts form submission destinations |
| `frame-ancestors 'none'` | Disallows embedding the page in frames |

Development adds `'unsafe-eval'` to support tooling; production omits it. Avoid saying the policy blocks all inline content: styles explicitly allow inline values, and the trusted theme script is authorized by nonce.

### D. The proxy passes context into rendering

```js
requestHeaders.set("x-nonce", nonce);
requestHeaders.set("Content-Security-Policy", csp);
requestHeaders.set("x-pkb-path", request.nextUrl.pathname + request.nextUrl.search);
```

The forwarded request headers let the renderer read the nonce and requested path. The response CSP tells the browser the policy to enforce. These are different directions of communication.

`x-pkb-path` later helps the dashboard return to the requested location after session refresh. The proxy overwrites these request-context headers with its own values.

The proxy is not where your account password is checked, and it does not query MongoDB in this file.

## 11. Related Next.js configuration

Open [next.config.mjs](../../my-app/next.config.mjs).

In addition to standalone output, it disables the framework's powered-by header and configures a 26 MB proxy body allowance. This allowance lets upload requests reach their handler; the upload handler still separately enforces the 20 MiB binary limit. A body allowance is not permission to upload arbitrary content.

The configured security headers include:

- HSTS: tells browsers receiving it over HTTPS to prefer HTTPS according to the policy. It does not itself create TLS or turn local HTTP into HTTPS.
- `X-Frame-Options: DENY`: restricts framing.
- `X-Content-Type-Options: nosniff`: asks browsers to honor declared content types.
- Referrer and Permissions policies: limit referrer disclosure and browser features.
- A restrictive API CSP, because API responses are data rather than executable pages.

This separates static header configuration from the per-request nonce-based page CSP.

## 12. Root layout and the landing page

Open [app/layout.js](../../my-app/app/layout.js) and [app/page.js](../../my-app/app/page.js).

The root layout is an async server component. It reads the nonce:

```js
const nonce = (await headers()).get("x-nonce") || undefined;
```

Its rendering structure is approximately:

```text
html
  head -> inline theme initialization script with nonce
  body
    ThemeProvider
      children -> current route content
      Toaster -> global notification display
```

`children` is the nested route content supplied by Next.js. It is not a database record or manually fetched page file.

`LandingPage()` also runs server-side and calls `getSessionUser()`. It redirects to `/dashboard` when it finds a valid user **or the presence of a refresh cookie**. A refresh cookie's presence alone does not authenticate the visitor; dashboard logic handles validation and possible renewal.

For a new visitor without an access cookie, `resolveAccessToken()` returns `null` early. The landing page does not need a user lookup simply to display its anonymous content. Health probes may still already have established a database connection separately.

### Why server and client components both matter

Server components can read server request context and use server-only libraries. Client component boundaries are marked with `"use client"` and allow state, effects, and browser interactions.

Client components can still participate in initial server rendering. Hydration is when React attaches interactive client behavior to the server-rendered interface. Do not equate `"use client"` with "no server-rendered HTML."

### Theme, fonts, and styling

[ThemeProvider](../../my-app/components/theme-provider.js) is a client component. It shares theme state through React context, updates classes on `<html>`, and stores the preference under `peekaboo-theme` in localStorage. The `system` choice follows the browser's color-scheme preference and listens for changes.

The layout's small initial script applies the stored theme before hydration, reducing a flash of the wrong colors. Its content is a fixed application script authorized by the CSP nonce, not user-supplied HTML. `suppressHydrationWarning` accommodates intentional differences on the relevant elements; it does not fix arbitrary rendering errors.

[globals.css](../../my-app/app/globals.css) imports Tailwind and defines shared color and layout tokens. Classes such as `bg-bg-1` use those tokens. Responsive prefixes such as `sm:` and `lg:` apply styles at different breakpoints.

[postcss.config.mjs](../../my-app/postcss.config.mjs) registers the Tailwind PostCSS plugin for processing styles. Fonts are loaded from application files with `next/font/local`, rather than fetching them from a third-party font host. The `Toaster` displays notifications triggered elsewhere; merely mounting it does not create a notification.

## 13. Clicking Get Started

The landing page contains:

```jsx
<Link href="/register">...</Link>
```

Next.js navigation loads the registration route, potentially using prefetched data. The resulting route tree is:

```text
app/layout.js
  -> app/register/layout.js
      -> app/register/page.js
```

The nested register layout sets its page title and returns `children`. The registration page provides the interactive form. Opening this page does not call `createUser()` or save account information. That begins on submission in Step 2.

## 14. Health checks: what they actually prove

Open [app/api/health/route.js](../../my-app/app/api/health/route.js).

```text
GET /api/health
  -> getDb()
  -> db.command({ ping: 1 })
  -> 200 if database responds, otherwise 503
```

Anonymous callers receive only a healthy/unhealthy status. An authenticated admin can receive timings, process uptime, and memory information. Raw database errors are logged rather than included in the public response. `force-dynamic` and no-cache headers prevent treating it as a fixed build-time page.

There are three different checks to distinguish:

| Check | What success establishes |
| --- | --- |
| MongoDB container ping | Database process responds |
| Web Dockerfile health check | HTTP endpoint responds with 200 **or 503** |
| Direct web health request requiring 200 | Web can connect to and ping its configured database |

The Dockerfile deliberately accepts `503` to support an isolated web smoke test without a database. Therefore a Docker `healthy` label alone does not establish that the application database is ready. None of these checks proves a full analysis job completes.

## 15. Development mode versus this production flow

The scripts in `package.json` map to:

| Command from `my-app` | Purpose |
| --- | --- |
| `npm run dev` | `next dev`: development server with development tooling |
| `npm run build` | `next build`: prepare production output |
| `npm start` | `next start`: serve a production build in the standard project setup |

The Docker runtime instead serves its standalone output with `node server.js`. Running only `npm run dev` does not automatically launch MongoDB or load Compose-mounted secret files. Host-side development needs appropriate environment configuration and access to the required services.

## 16. Observation exercise without changing data

These are suggested commands to run yourself from the repository root; writing this guide did not start or rebuild the stack.

```powershell
docker compose ps -a
```

Look for the one-shot initializer's successful exit and the ongoing web/database services. A completed initializer is expected to exit; it does not need to remain running.

```powershell
docker compose logs --tail 30 web mongodb
```

Use logs to distinguish a startup error from a later request error. Keep credentials out of screenshots.

```powershell
curl.exe -i http://localhost:3000/api/health
```

Look at the HTTP status and JSON, not only the container label. Then open the site in a private browser window to observe the anonymous landing page instead of an existing-session redirect.

In browser DevTools:

1. Open Network and reload the landing page.
2. Inspect the document response's Content Security Policy.
3. Observe CSS, font, and script requests.
4. Click Get Started and observe navigation to `/register`.
5. Confirm that opening the form is different from a `POST /api/auth/register` submission.

Do not paste secret values or authentication cookies into shared reports.

## 17. Common failure scenarios

| Observation | Where to reason next |
| --- | --- |
| Browser cannot connect at all | Is web running, listening on port 3000, and published to the host? |
| MongoDB never reaches healthy | Database logs, secret-file access, persistent data, startup configuration |
| `/api/health` returns 503 | Web's configured URI, database credentials, service connectivity, database logs |
| Docker says web is healthy but health URL returns 503 | The Dockerfile accepts 503; inspect application database readiness separately |
| Landing page redirects unexpectedly | Existing access or refresh cookies; use a private window for the new-user flow |
| A POST is refused with CROSS_ORIGIN | API proxy branch, Origin/Host headers, reverse-proxy setup |
| An inline script is blocked | CSP header, script nonce, and nonce propagation into the layout |
| Source edits are absent in the container | Existing production image may need rebuilding |

## 18. Evaluation answers and checkpoint

**What starts first?**

The initializer must complete before its dependent services. MongoDB must become healthy before web starts. Other services follow their own dependencies; this is not one completely sequential startup script.

**Does 01-init.js run on every application start?**

No. The Mongo image runs it during fresh database initialization. Existing data is retained through its named volume. Application code separately assures additional indexes.

**Where is the default website admin created?**

In the user-store initialization logic when a relevant user operation first ensures it, provided the configured initial password is available. It is not inserted by the Mongo initialization script.

**Does proxy.js log users in?**

No. It applies request-origin checks and page security/context headers. Authentication is performed by route/session logic.

**What is the nonce for?**

It authorizes intended scripts under the page CSP. It is unrelated to the user's access token.

**Does the browser talk to MongoDB?**

No. The browser talks HTTP to Next.js, and server-side code uses the MongoDB driver on the internal network.

**Why use a root layout?**

To share document structure, styles, fonts, theme setup, and notifications across routes.

### Explain these without reading

1. Image versus container versus volume.
2. Build time versus runtime versus request time.
3. Why `mongodb:27017` works from the web container.
4. The exact point where the web reads secret files.
5. First-start database initialization versus lazy database connection.
6. What the two branches of `proxy()` do.
7. Incoming request context versus outgoing response headers.
8. How the root layout, landing page, and theme provider relate.
9. Why merely opening Register does not create a user.
10. Why a responding web container is different from an operational full stack.

### A short explanation to rehearse

> I start the stack using Docker Compose. It prepares the service configuration and persistent storage, initializes missing secrets, starts MongoDB, and waits for its health check before starting the web service. The web command reads its configuration from secret files and launches the standalone Next.js server. A browser request reaches the published web port. The matching proxy adds page security headers and a nonce, and Next.js renders the route inside the shared layout. The browser loads the styling and client JavaScript, then hydrates interactive components. Database connections are requested lazily and reused through a cached client. Following Get Started opens the registration form; submitting it is the next flow.

## Next step

[Continue to Step 2: registration](02-registration.md). It begins at the form's `onSubmit={handleRegister}` and follows `POST /api/auth/register` through validation, password hashing, database writes, session creation, cookies, and the dashboard redirect.
