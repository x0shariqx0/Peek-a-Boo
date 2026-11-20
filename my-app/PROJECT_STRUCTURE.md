# Web Portal Architecture & Project Structure Guide

The Peek-a-Boo web dashboard is built with Next.js (App Router), React, Tailwind CSS, and MongoDB. It strictly enforces a separation between route handlers (`app/`), UI components (`components/` & `app/**/_components/`), and reusable business domains (`lib/`).

---

## Directory Blueprint

```text
my-app/
├── app/                           # App Router routes and page layouts
│   ├── api/                       # Backend API route handlers
│   │   ├── account/               # User profile and password update endpoints
│   │   ├── auth/                  # Login, registration, session, and logout endpoints
│   │   ├── health/                # System health check & MongoDB ping probe
│   │   └── jobs/                  # Binary analysis submission & report download endpoints
│   ├── dashboard/                 # Protected analyst dashboard pages
│   │   ├── admin/                 # User access management
│   │   ├── artifacts/             # Stored binary artifacts repository
│   │   ├── help/                  # Platform documentation & manual
│   │   ├── jobs/                  # Job history, tracking, & analysis details
│   │   ├── new-analysis/          # Binary file upload interface
│   │   ├── reports/               # Analysis reports gallery
│   │   ├── settings/              # User settings (profile, password)
│   │   ├── system/                # System telemetry & diagnostics
│   │   └── _components/           # Dashboard navigation sidebar & layout controls
│   ├── login/                     # User login page
│   └── register/                  # User account registration page
│
├── components/                    # Shared, reusable UI design system components
│   └── ui/                        # Badges, cards, modals, skeletons
│
├── lib/                           # Core business logic & domain services
│   ├── api/                       # Standard response envelope & Zod request validation
│   ├── auth/                      # PBKDF2 password hashing & HMAC-SHA256 JWT tokens
│   ├── database/                  # MongoDB client caching, GridFS storage, & indexing
│   ├── jobs/                      # Job lifecycle store & Python analyzer orchestrator client
│   ├── security/                  # Sliding-window rate limiter & brute force protection
│   ├── session/                   # Cookie-based authenticated user resolution
│   └── users/                     # User persistence & profile store
│
└── tests/                         # Automated unit & integration tests
    ├── auth.test.mjs              # Password hashing & JWT signing test suite
    ├── security.test.mjs          # Rate limiter boundary test suite
    └── validation.test.mjs        # Zod input validation schemas test suite
```

---

## Architecture Mental Model

1. **Routes (`app/**/page.js`)**: Decide URLs and compose user interface components.
2. **API Handlers (`app/api/**/route.js`)**: Receive requests, validate JSON payloads against Zod schemas in `lib/api/schemas.js`, execute business logic via `lib/*`, and return standard `apiSuccess` / `apiError` responses.
3. **Domain Libraries (`lib/*`)**: Pure, testable business services. They own database queries, security calculations, and external microservice communication.
4. **Binary Storage**: All uploaded binaries and generated output files are stored directly in **MongoDB GridFS** buckets, eliminating temporary disk files.
