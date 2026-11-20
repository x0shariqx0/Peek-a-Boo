# 🗺️ Master Project Directory & Service Map

This document serves as your quick reference guide for the **Peek-a-Boo Final Year Project (FYP)**. It maps every folder, sub-service, and file to its exact purpose so anyone reading the repository can immediately understand the system architecture.

---

## 1. System Overview & Service Separation

Peek-a-Boo is structured as a **containerized multi-service platform** composed of three operational domains:

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        Peek-a-Boo Platform                             │
├─────────────────────┬───────────────────────────┬──────────────────────┤
│ 1. Web Portal & API │ 2. PE Analysis Engine     │ 3. Binary Lifter     │
│ (my-app/)           │ (FYP_initial_analyzer/)   │ (PKB-lifter/)        │
│ Next.js App Router  │ Python Flask Microservice │ C++17 / LLVM IR      │
│ React 19 + Tailwind │ Mandiant CAPA + DIE       │ De-obfuscation tool  │
└──────────┬──────────┴─────────────┬─────────────┴──────────────────────┘
           │                        │
           ▼                        ▼
┌─────────────────────────────────────────────────┐
│               4. Shared Data Layer              │
│ (database/ & MongoDB 7 with GridFS)             │
└─────────────────────────────────────────────────┘
```

---

## 2. Directory-by-Directory Reference

### Root Directory
| Folder / File | Exact Role |
| :--- | :--- |
| `my-app/` | **Web Portal & REST API service**. Full-stack Next.js dashboard handling user auth, binary uploads, and analysis visualization. |
| `FYP_initial_analyzer/` | **PE Analysis Engine microservice**. Python Flask orchestrator running CAPA and Detect It Easy (DIE) in Docker. |
| `PKB-lifter/` | **Binary Lifter engine**. Standalone C++17 research tool using LLVM and Remill for lifting x86/x64 PE binaries to intermediate representation (IR). |
| `database/` | **Database configuration**. Contains MongoDB initialization scripts (`database/init/01-init.js`) creating indexes and roles. |
| `docs/` | **System documentation**. Architecture guides, database ERDs, container specs, and walkthroughs. |
| `.github/` | **DevOps & Automation**. CI/CD multi-stage GitHub Actions workflows (`ci.yml`). |
| `docker-compose.yml` | **Multi-service orchestrator**. Launches `web`, `analysis-engine`, and `mongodb` together with automatic health checks. |
| `.env` / `.env.example` | **Environment configuration**. Secret keys, database credentials, and service ports. |

---

### Inside the Web Portal (`my-app/`)

```text
my-app/
├── app/                                 # Next.js App Router (Routes & Endpoints)
│   ├── api/                             # Server API Route Handlers
│   │   ├── account/                     # Account self-service
│   │   │   ├── password/route.js        # PATCH: Password change endpoint (Zod validated)
│   │   │   └── profile/route.js         # GET / PATCH: User profile endpoint
│   │   ├── auth/                        # Security & Session Authentication
│   │   │   ├── login/route.js           # POST: Authentication with rate-limiting, JWT & refresh token
│   │   │   ├── register/route.js        # POST: New user registration with dual-token issuance
│   │   │   ├── me/route.js              # GET: Current authenticated session payload
│   │   │   ├── refresh/route.js         # POST: Refresh Token Rotation (RTR) & session renewal
│   │   │   ├── revoke-sessions/route.js # POST: Global session invalidation ("Logout all devices")
│   │   │   └── logout/route.js          # POST: Session revocation & cookie cleanup
│   │   ├── health/route.js              # GET: System health & MongoDB ping probe
│   │   └── jobs/                        # PE Binary Analysis Jobs
│   │       ├── route.js                 # GET (list user jobs) & POST (submit PE binary)
│   │       ├── stream/route.js          # GET: Live Server-Sent Events (SSE) status stream
│   │       └── [id]/
│   │           ├── route.js             # GET: Specific job status & details
│   │           ├── download/route.js    # GET: Download de-obfuscated binary from GridFS
│   │           └── report/route.js      # GET: Download complete JSON report
│   │
│   ├── dashboard/                       # Protected Analyst Portal UI
│   │   ├── admin/page.js                # Administrator user management panel
│   │   ├── artifacts/page.js            # Uploaded and generated PE artifacts view
│   │   ├── help/page.js                 # User manual and system documentation
│   │   ├── new-analysis/page.js         # PE binary upload & submission form
│   │   ├── reports/page.js              # Executive analysis reports gallery
│   │   ├── settings/                    # Profile & security settings
│   │   ├── system/page.js               # Microservice telemetry & server status
│   │   ├── jobs/
│   │   │   ├── page.js                  # Table of all submitted analysis tasks
│   │   │   └── [id]/                    # Decomposed Modular Job Details View:
│   │   │       ├── page.js              # Top-level job page orchestrator (<100 lines)
│   │   │       └── _components/         # Self-Explanatory Specialized Viewers:
│   │   │           ├── job-summary-card.js       # Status, dates, and download buttons
│   │   │           ├── pe-headers-view.js        # Hashes, ASLR/DEP pills, section entropy
│   │   │           ├── capa-capabilities-view.js # Mandiant CAPA attack rules
│   │   │           ├── die-analysis-view.js      # Detect It Easy compilers & packers
│   │   │           ├── interesting-strings-view.js # URLs, IPs, registry keys with copy button
│   │   │           └── execution-logs-card.js    # Job execution timeline
│   │   └── _components/dashboard-nav.js # Persistent dashboard sidebar navigation
│   │
│   ├── login/page.js                    # User login screen
│   ├── register/page.js                 # Account registration screen
│   ├── layout.js                        # Global application root layout & fonts
│   └── page.js                          # Landing page & session router
│
├── components/                          # Shared UI Components & Themes
│   ├── theme-provider.js                # React Context Theme Provider (Dark / Light / System)
│   └── theme-toggle.js                  # Accessible Theme Switcher Control (Sun / Moon / Auto)
│
├── lib/                                 # Reusable Domain Services & Business Logic
│   ├── api/                             # API Response Standardization & Schemas
│   │   ├── fetcher.js                   # SWR HTTP client data fetcher
│   │   ├── response.js                  # Standard success & error envelope builder
│   │   ├── schemas.js                   # Zod validation schemas (login, register, passwords)
│   │   └── validation.js                # Reusable JSON request validator helper
│   ├── auth/                            # Cryptography & Session Management
│   │   ├── index.js                     # PBKDF2 hashing, HMAC-SHA256 JWT & Refresh Tokens
│   │   └── sessions.js                  # MongoDB Session storage & revocation store
│   ├── database/mongodb.js              # MongoDB client, connection pool, GridFS bucket, & indexes
│   ├── hooks/                           # Custom React Hooks
│   │   └── use-job-stream.js            # Live SSE event subscriber & SWR cache mutator
│   ├── jobs/store.js                    # MongoDB job repository & Python analyzer HTTP client
│   ├── security/                        # Application Security & Audit Logging
│   │   ├── audit-logger.js              # Structured security audit event logger & MongoDB store
│   │   └── rate-limit.js                # Sliding window memory rate limiter
│   ├── session/index.js                 # Cookie-to-user JWT resolver
│   └── users/store.js                   # MongoDB user repository & credential manager
│
├── tests/                               # Automated Test Suites (Native node:test)
│   ├── audit-logger.test.mjs            # Audit logger event structure & client IP extraction
│   ├── auth.test.mjs                    # Password hashing, JWT lifecycle, & Refresh Token Rotation
│   ├── security.test.mjs                # Rate limiter boundaries & header generation
│   └── validation.test.mjs              # Zod input schema edge-case tests
│
├── Dockerfile                           # Multi-stage production container with non-root user & HEALTHCHECK
├── next.config.mjs                      # Next.js standalone build & OWASP Content Security Policy (CSP)
└── vitest.config.mjs                    # Test runner configuration
```

---

### Inside the PE Analysis Engine (`FYP_initial_analyzer/`)

```text
FYP_initial_analyzer/
├── orchestrator/                        # Pipeline Orchestration Core
│   ├── main.py                          # Flask REST API server (receives binary from Web Portal)
│   ├── pipeline.py                      # Stage execution orchestrator
│   ├── dedup.py                         # SHA256 caching & duplicate detection
│   └── status.py                        # Job execution status tracking
│
├── stages/                              # Analysis Execution Stages
│   ├── base_stage.py                    # Base stage interface class
│   └── stage_01_initial/
│       └── runner.py                    # Static analysis executor (runs CAPA & DIE)
│
├── config/pipeline.yaml                 # Stage execution sequence & tool timeouts
├── Tools/                               # Embedded Static Analysis Tool Binaries
│   ├── capa                             # Mandiant CAPA behavior extraction tool
│   └── die_linux_portable/              # Detect It Easy (DIE) Linux portable suite
│
├── Dockerfile                           # Container definition with python & tool dependencies
└── requirements.txt                     # Python packages (Flask, PyYAML, pefile)
```

---

## 3. Bogus & Redundant Items Cleaned Up

1. **Dead Migration Script Removed**:
   - `my-app/package.json` had `"migrate:json-to-mongo": "node scripts/migrate-json-to-mongodb.mjs"`, which referred to a non-existent folder. Removed.
2. **Package Name Standardized**:
   - Renamed generic `"my-app"` to `"peekaboo-web"` to match production Docker container tagging.
3. **Ghost Disk Storage Cleaned**:
   - Outdated documentation claimed input binaries were saved to `/uploads/` and `/outputs/` on disk. In reality, all files are stored cleanly in **MongoDB GridFS**. The docs have been updated to reflect the true architecture.
4. **The 600-Line Monolith Decomposed**:
   - `app/dashboard/jobs/[id]/page.js` was previously 589 lines of mixed responsibilities. It is now decomposed into 5 dedicated, clean subcomponents under `app/dashboard/jobs/[id]/_components/`.
5. **Root `.gitignore` Hardened**:
   - Added ignores for Python compilation artifacts (`__pycache__`, `*.pyc`, `venv`) and CMake/C++ build artifacts (`build/`, `*.obj`).

