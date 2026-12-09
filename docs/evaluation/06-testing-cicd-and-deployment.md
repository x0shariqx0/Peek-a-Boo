# Step 6: Testing, CI/CD, deployment, and evaluation rehearsal

[Index](README.md) | [Previous: results and account management](05-results-settings-and-logout.md)

## 1. Start with the delivery flow

```text
Code changes
  -> push or pull request targeting main/master
  -> CI: web lint/tests/build and Python tests
  -> dependent web Docker build + smoke test
  -> separate full-stack Selenium workflow
Release tag or manual Deploy run
  -> for VM deployment: require both workflows successful on exact commit
  -> build version-tagged images and publish to GHCR
  -> dependent deployment job connects to VM over SSH
  -> transfer Compose/configuration files
  -> pull selected images and recreate services
  -> verify health and optional public HTTPS
  -> rehearse actual user flow on deployed site
```

The repository contains this automation. Source files establish intended behavior; successful run logs, published images, and a verified deployment establish execution. Creating these study guides did not execute a release or validate the live VM.

## 2. Vocabulary and source map

| Term | Meaning here |
| --- | --- |
| CI | Automatically check integration of code changes through builds and tests |
| CD | Publish a selected release and, when requested/triggered, roll it onto the VM |
| Workflow | GitHub Actions YAML defining triggers and jobs |
| Runner | Machine executing a job, here generally `ubuntu-latest` |
| Job | A group of steps executing in its own runner environment |
| Step | One action or shell script in a job |
| Action | Reusable automation called through `uses:` |
| GHCR | GitHub Container Registry, storing built images |
| Artifact | Here, a saved CI report/log/screenshot; distinguish it from a user's analysis artifact |
| Cache | Reusable downloaded packages/build layers to reduce repeated work |

| Source | What to inspect |
| --- | --- |
| [Package scripts](../../my-app/package.json) | Actual npm commands |
| [ESLint configuration](../../my-app/eslint.config.mjs) | Configured rules and ignores |
| [Web tests](../../my-app/tests) | Node test suites and setup |
| [Selenium guide](../../tests/e2e/README.md) | Local E2E setup and evidence |
| [Selenium fixtures](../../tests/e2e/conftest.py) | Browser, credentials, waits, failure screenshots |
| [Auth E2E tests](../../tests/e2e/test_auth.py) | Public pages and account journey |
| [Upload E2E tests](../../tests/e2e/test_analysis.py) | User-facing processing integration |
| [CI workflow](../../.github/workflows/ci.yml) | Web/Python checks and web smoke test |
| [E2E workflow](../../.github/workflows/e2e.yml) | Full-stack Selenium automation |
| [Deploy workflow](../../.github/workflows/deploy.yml) | Release gate, registry publishing, VM rollout |
| [Web Dockerfile](../../my-app/Dockerfile) | Multi-stage production image |
| [Base Compose](../../docker-compose.yml) | Local/base service configuration |
| [Production overlay](../../deploy/docker-compose.prod.yml) | Registry images, loopback port, optional Caddy |
| [Caddyfile](../../deploy/Caddyfile) | Domain and reverse proxy |
| [Deployment guide](../DEPLOYMENT.md) | Existing operational instructions |

## 3. The tests your web code actually has

From `my-app`, these scripts are defined:

```text
npm run lint  -> eslint
npm test      -> node --import ./tests/setup-env.mjs --test tests/*.test.mjs
npm run build -> next build
```

On your PowerShell environment, `npm.cmd` can be used if execution policy prevents invoking the `npm.ps1` wrapper. The commands above describe the package scripts; this documentation task has not run them.

`setup-env.mjs` supplies a test-only JWT secret when one is absent. It does not install a production fallback secret. Node's built-in test runner executes assertions and test suites.

| Suite | Examples of coverage | What it does not establish alone |
| --- | --- | --- |
| `auth.test.mjs` | Hash verification, malformed hashes, JWT signatures/expiry, refresh-token type separation | Complete browser login or MongoDB session rotation |
| `validation.test.mjs` | Login/register/password schema acceptance and rejection | Every HTTP parsing/route failure |
| `security.test.mjs` | Rate-limit counters and response headers | Distributed or sustained-load behavior |
| `audit-logger.test.mjs` | Client metadata and structured audit fields | Database audit persistence; test mode bypasses that write |
| `lift.test.mjs` | Web schema/options, PE probe, artifact helpers, progress and IR helpers | Engine algorithm correctness on arbitrary inputs |
| `harness.test.mjs` | Web-side generated-command and artifact helper behavior | Executing every generated program |

Read the assertions instead of relying on suite names. For example, the auth suite's refresh-token heading does not itself prove that a real database-backed rotation race was exercised. The workflow's broad label “Unit & Integration Tests” is not a measurement of every integration path.

Lint checks configured code rules, tests check specified behavior, and a production build checks that deployable application output can be produced. Passing one does not replace the others. None is a complete security audit or a proof of all stated performance targets.

## 4. CI YAML, one job at a time

`ci.yml` runs on pushes to `main`/`master` and pull requests targeting those branches. Its concurrency group combines workflow and ref, and `cancel-in-progress: true` avoids continuing stale runs for that group.

### Web job: code-quality-and-tests

The job checks out source, installs Node 22, enables npm caching based on the lockfile, and uses `my-app` as the default directory for shell steps.

```text
npm ci
  -> npm audit --audit-level=high || true
  -> npm run lint
  -> npm test
  -> npm run build
```

`npm ci` uses the committed lockfile rather than selecting a new dependency graph on every run. The dependency cache improves downloads; it does not make dependency installation or checks unnecessary.

The audit has `|| true`, so its nonzero exit does not fail this step. It is informational in this workflow. Lint, tests, and build are ordinary failing checks when their commands fail. Do not say a high-severity dependency finding necessarily blocks release through this audit command.

### Python job: engine-tests

This independent job installs Python 3.12, dependencies, and pytest, then runs tests with a JUnit XML report. Tests requiring unavailable tools or host-only fixtures can skip. Your explanation only needs its role as a dependency-service test stage, not the engine implementation.

The JUnit report upload uses `if: always()` so reporting is attempted even when a preceding test step fails.

### Docker job: docker-build-check

```yaml
needs: [code-quality-and-tests, engine-tests]
```

This job waits for both prerequisites and normally proceeds only after their success. By contrast, the initial web and Python jobs can run independently. Separate jobs do not share one Node process or one ordinary filesystem; checkout/setup is repeated as needed.

Buildx builds the web image with `push: false` and `load: true`, so it is available to the runner's Docker daemon without publishing a release.

The smoke script starts that image with a generated JWT secret and a MongoDB URI but no running database. It probes `/api/health`, accepting 200 **or 503**, with retries. A shell trap removes the test container on exit.

This establishes that the built web container responds. It deliberately does not establish successful database connectivity. The full-stack check below requires a successful application health response.

## 5. Full-stack Selenium workflow

`e2e.yml` runs on pushes/pull requests for `main`/`master`, by manual dispatch, and on its nightly schedule `0 3 * * *`: 03:00 UTC, or 08:00 in Asia/Karachi. This describes the schedule configuration, not a guarantee of an exact runner start time.

It allows up to 90 minutes because building the dependency-service image can be expensive. It prepares runner disk space, configures Buildx, builds both required images with separate cache scopes, loads them, and starts:

```sh
docker compose up -d --no-build
```

Readiness requires all of the following:

- Web container health label is healthy.
- Engine container health label is healthy.
- Direct `/api/health` request succeeds, establishing the web's database-backed check.
- Worker service is running.

This still does not prove processing succeeds; the subsequent user-flow test adds that evidence for its sample.

The runner installs Python/Selenium requirements. It reads the generated admin password from the web container, assigns it to the test environment, and registers it for masking in Actions logs. `PKB_URL` points to the runner's local web port.

### What the browser tests do

`conftest.py` creates Chrome, supplies waits and login helpers, and closes the driver after each fixture use. Headless mode runs a real browser without displaying a window. Selenium waits for conditions such as visibility or navigation rather than assuming every render is immediate.

`test_auth.py` checks:

1. Landing-page content and links.
2. Anonymous dashboard access redirects to login.
3. Bad credentials produce feedback.
4. Admin sign-in/navigation and sign-out.
5. Registration, ordinary-user navigation, logout, and another login.

`test_analysis.py` checks an invalid PE preview and a small bundled sample's upload-through-results journey. The artifact check uses a fetch with the browser's session and checks status, size, and compressed magic bytes where applicable. That is useful contract evidence for this scenario; it is not proof of arbitrary-binary semantic equivalence.

The tests create real temporary-stack account/job data. The invalid-file test mainly exercises browser rejection; it should not be cited as the sole proof of server-side upload rejection.

On failure, fixtures save screenshots and page source. The workflow collects container logs on failure, uploads artifacts with `if: always()`, and tears down the stack with volumes. Volume deletion here is scoped to a disposable CI stack; do not copy that cleanup habit to the installation whose user data you need.

## 6. Deploy triggers and the exact-commit gate

`deploy.yml` is triggered by `v*` tags or manual dispatch with a boolean deployment option defaulting to false. It serializes the deploy concurrency group and does not cancel an active deployment just because another request arrives.

The workflow has two jobs: `publish`, then `deploy` with `needs: publish`.

Before publishing for a tag release or a manual VM deployment, it queries GitHub Actions runs for both `ci.yml` and `e2e.yml`, using the checked-out commit SHA and `event=push`. It selects runs on `main`/`master` and requires their selected latest conclusion to be `success`.

This means:

- A successful run on an older commit is insufficient.
- A successful pull-request run alone is insufficient for this gate.
- A missing, in-progress, failed, or cancelled selected run does not satisfy it.
- The script checks and fails; it is not an indefinite wait for CI to finish.

A manual publish-only run skips that gate and skips the VM deployment job. It can therefore test registry publishing separately. Be precise about that exception when describing release protection.

The publish job requests `actions: read` to inspect runs, `contents: read` for source, and `packages: write` for registry publishing. Permissions describe the workflow token, not website-user roles.

## 7. Publishing images to GHCR

The metadata step lowercases the repository owner and chooses either the release tag or `sha-<first-12-commit-characters>` for a manual non-tag ref.

The web image path is:

```text
ghcr.io/<owner>/peekaboo-web:<selected-tag>
```

The dependency-service image is similarly tagged as `peekaboo-engine`. Both also receive `latest`, and labels record repository source and revision. `latest` can move; the production overlay selects `PKB_IMAGE_TAG` to identify the chosen release. Tags are identifiers in this configuration, not cryptographic image-digest pinning.

The workflow logs into GHCR using its provided GitHub token and builds with `push: true`. Build-layer caches reduce repeated compilation/download work but do not replace the release checks.

It builds images again for publishing rather than promoting the exact already-tested local CI image digest. The source commit is gated, but do not describe this as an immutable tested-image promotion system. Remote package inputs and unpinned base tags can also influence a later rebuild.

## 8. Connecting to and updating the VM

The deploy job uses environment `production`. Whether that environment requires a human reviewer is a repository setting, not a guarantee encoded by this YAML.

It requires secrets `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, and `DEPLOY_KNOWN_HOSTS`. The deployment directory defaults to `/opt/peekaboo`; `PKB_DOMAIN` optionally enables HTTPS configuration.

The script creates a private SSH key file, applies restrictive permissions, writes pinned known-host entries, and enables strict host checking. This checks the remote server identity instead of blindly accepting whatever host answers.

`rsync` transfers Compose files, the secret initializer, database initialization scripts, and the deployment directory. The VM receives runnable images from GHCR, not a request to compile the web source itself.

On the VM, it updates relevant `.env` entries for:

```text
COMPOSE_FILE=docker-compose.yml:deploy/docker-compose.prod.yml
PKB_REGISTRY_OWNER=<owner>
PKB_IMAGE_TAG=<selected-tag>
```

When a domain is supplied, it enables the HTTPS profile and sets the domain and trusted proxy count. Existing secret files/volumes are retained. The script does not migrate database records or automatically rotate existing MongoDB credentials.

It sends registry credentials through stdin for a temporary login, checks `docker compose config --quiet`, pulls images, and runs:

```sh
docker compose up -d --no-build --pull never --remove-orphans
```

The pull was already done. This command starts/recreates services from the chosen images; it is not a database reset. This is a Compose rollout, not a blue/green or guaranteed zero-downtime deployment.

## 9. Production overlay, Caddy, and health verification

The production overlay resets web/engine build settings and supplies registry image names. `!override` replaces the web port publication with:

```text
127.0.0.1:3000:3000
```

The host's web port is loopback-bound. The optional Caddy service publishes ports 80/443 and joins the frontend network. Its configuration is:

```caddyfile
{$PKB_DOMAIN} {
    reverse_proxy web:3000
}
```

The intended public request path is browser HTTPS to Caddy, then internal proxy traffic to Next.js. With a valid domain, DNS/network reachability, and appropriate certificate setup, Caddy provides the HTTPS endpoint. Merely placing a domain variable in YAML does not prove public reachability or certificate issuance succeeded.

`TRUSTED_PROXY_COUNT=1` makes the application's forwarded-client-address handling match the intended single trusted proxy. Proxy/header trust is a deployment relationship, not a property every arbitrary forwarded header possesses. `proxy.js` inside Next.js remains a separate application interception layer.

The workflow waits for web/engine health, a running worker, and a successful direct web health request. If configured, it also requests the public HTTPS health URL with retries. It then writes a deployment summary. Those checks do not run the complete Selenium suite again on the VM; perform a deployed user-flow verification for that evidence.

## 10. Troubleshooting and rollback

| Failure point | Evidence to inspect |
| --- | --- |
| npm install/build | Lockfile, package setup, build logs, runtime version |
| Tests | Named failed assertion and report; distinguish failure from skip |
| Docker smoke | Container logs and whether HTTP responds at all |
| Full-stack readiness | Web health response, MongoDB startup, engine label, running worker |
| Selenium interaction | Screenshot, DOM/page source, timing condition, server logs |
| Release gate | Exact SHA, event type, branch, latest run conclusion |
| Registry push/pull | Token permissions, image owner/name/tag, package visibility |
| SSH | Key, username, hostname, pinned host key, network access |
| HTTPS | DNS, ports, Caddy logs, domain/certificate configuration |
| Runtime account/data | Mounted volumes and configured credentials; preserve data while investigating |

The documented rollback is to redeploy a previously verified release commit and its matching images while preserving volumes. There is no automatic rollback step in this workflow. A failed health check can leave an updated or partially updated installation requiring inspection. Rolling back code also does not undo database mutations.

The code/configuration does not establish database backup/restore, all retention requirements, distributed rate limiting, or measured uptime/load guarantees. Describe those as separate operational work if asked.

## 11. Final demonstration route

Use a prepared local or verified deployed installation. The following is a presentation sequence, not an instruction to trigger a production release during evaluation:

1. Show service status and explain image/container/volume boundaries.
2. Open the anonymous landing page and explain proxy plus root layout.
3. Register a disposable user; trace the POST, hash, two account records, session, and redirect.
4. Explain login and session refresh using the relevant source functions.
5. Open dashboard/history and identify the owner-filtered jobs request.
6. Submit a small sample and explain multipart validation, GridFS, job metadata, and asynchronous response.
7. Show status updates, stored report, and a real available artifact download.
8. Show Settings and explain sensitive changes and other-session revocation.
9. If needed, use an admin account to show authorized system-wide listings while distinguishing static labels from live checks.
10. Logout and revisit the protected dashboard.
11. Show the three workflow files and, if available, actual run evidence for the release you claim.

Keep a completed owned job ready in case processing exceeds presentation time. Do not present a pending/failed processing stage as complete or expose initial-secret logs and token values on screen.

## 12. Evaluation questions

**Is CI the same as deployment?** No. CI checks changes. Publishing and deployment are separate release actions in this repository.

**Do all workflow jobs execute sequentially?** No. Independent jobs can run concurrently; `needs` creates explicit dependencies.

**Why npm ci?** It installs the lockfile-defined dependency tree reproducibly and catches manifest/lockfile mismatch instead of silently updating the lock.

**Why is 503 accepted in one check and rejected later?** The isolated smoke test expects no database. Full-stack readiness requires the database-backed endpoint to succeed.

**Does a green workflow prove production works?** It proves its configured checks passed in that run. Production rollout and public user-flow checks are separate evidence.

**Does every push deploy?** Branch pushes trigger CI/E2E. Deployment uses a `v*` tag or explicit manual deployment option.

**What survives container replacement?** Named volumes preserve configured persistent data/secrets unless deliberately removed. The container's writable layer is not the persistence strategy.

**Why pinned SSH host keys?** To verify the deployment server identity and fail when the expected host key does not match.

### Rehearsal answer

> Branch changes run web lint, tests, a production build, dependency-service tests, and a dependent web-image smoke check. A separate Selenium workflow starts the full stack and drives the user journey. A tag release or requested VM deployment requires successful push runs of both workflows on the exact selected commit. The workflow publishes versioned images to GHCR, connects to the VM with verified SSH host identity, updates Compose configuration, pulls images, recreates services while keeping data volumes, and verifies health and optional HTTPS. Actual run records are the evidence that this process completed.

## You have completed the six-part route

Return to the [study index](README.md). Practice explaining the complete user flow first, then open the source functions when asked for detail. For every claim, distinguish implemented source behavior, observed test evidence, and work that remains outside the current implementation.
