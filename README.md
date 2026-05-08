# PEEK-A-BOO

Automated LLVM-based framework for de-obfuscation of obfuscated PE binaries.

This repository contains the Final Year Project web application layer: a Next.js 16 portal with custom authentication, protected dashboard routes, MongoDB-backed persistence, and a prototype binary-analysis workflow. The real LLVM de-obfuscation backend is still future scope; the current job pipeline simulates analysis so the full web flow can be demonstrated.

## Project Snapshot

- Framework: Next.js App Router with React 19
- Styling: Tailwind CSS v4
- Auth: Custom JWT stored in an HTTP-only cookie
- Password hashing: PBKDF2 with SHA-256 and per-user salt
- Session protection: server-side dashboard guard plus API-level checks
- Primary data store: MongoDB
- User store: MongoDB `users` collection
- Job store: MongoDB `jobs` collection
- Runtime files: uploaded binaries in `uploads/` and generated outputs in `outputs/`
- Runtime: Node.js for auth, account, and job API routes

## Repository Structure

```text
Final Year Project/
|-- .env.example
|-- .gitignore
|-- docker-compose.yml
|-- README.md
|-- docs/
|   |-- CONTAINER_ARCHITECTURE.md
|   `-- PROJECT_WALKTHROUGH.md
|-- database/
|   |-- README.md
|   |-- docker-compose.yml
|   |-- .env.example
|   `-- init/
|       `-- 01-init.js
`-- my-app/
    |-- app/
    |   |-- api/
    |   |   |-- account/
    |   |   |   |-- profile/route.js
    |   |   |   `-- password/route.js
    |   |   |-- auth/
    |   |   |   |-- login/route.js
    |   |   |   |-- logout/route.js
    |   |   |   |-- me/route.js
    |   |   |   `-- register/route.js
    |   |   `-- jobs/
    |   |       |-- route.js
    |   |       `-- [id]/
    |   |           |-- route.js
    |   |           |-- download/route.js
    |   |           `-- report/route.js
    |   |-- dashboard/
    |   |   |-- _components/dashboard-nav.js
    |   |   |-- admin/page.js
    |   |   |-- artifacts/page.js
    |   |   |-- help/page.js
    |   |   |-- jobs/page.js
    |   |   |-- jobs/[id]/page.js
    |   |   |-- new-analysis/page.js
    |   |   |-- reports/page.js
    |   |   |-- reports/[id]/page.js
    |   |   |-- settings/page.js
    |   |   |-- settings/profile/page.js
    |   |   |-- settings/password/page.js
    |   |   |-- system/page.js
    |   |   |-- layout.js
    |   |   `-- page.js
    |   |-- login/page.js
    |   |-- register/page.js
    |   `-- page.js
    |-- lib/
    |   |-- auth/index.js
    |   |-- database/mongodb.js
    |   |-- jobs/store.js
    |   |-- security/rate-limit.js
    |   |-- session/index.js
    |   |-- users/store.js
    |   `-- index.js
    |-- scripts/
    |   `-- migrate-json-to-mongodb.mjs
    |-- PROJECT_STRUCTURE.md
    |-- package.json
    `-- data/ (legacy JSON files, only needed for one-time migration)
```

## How To Understand The Project

Start with these files in order:

1. `docs/PROJECT_WALKTHROUGH.md`
2. `docs/CONTAINER_ARCHITECTURE.md`
3. `my-app/app/page.js`
4. `my-app/app/dashboard/layout.js`
5. `my-app/lib/auth/index.js`
6. `my-app/lib/database/mongodb.js`
7. `my-app/lib/session/index.js`
8. `my-app/lib/users/store.js`
9. `my-app/lib/jobs/store.js`
10. `my-app/app/api/auth/login/route.js`
11. `my-app/app/api/jobs/route.js`
12. `my-app/app/dashboard/new-analysis/page.js`

That path gives you the story from routing, to login, to protected pages, to MongoDB persistence, to job upload and tracking.

## Features Implemented

- User registration and login with server-side validation
- Signed JWT session stored in `auth_token` HTTP-only cookie
- Session introspection endpoint at `/api/auth/me`
- Logout endpoint that clears the auth cookie
- Auth rate limiting on login and registration endpoints
- Account profile update endpoint
- Account password change endpoint
- Protected dashboard shell and authenticated redirects
- Role-based admin pages at `/dashboard/admin` and `/dashboard/system`
- MongoDB-backed user and job persistence
- Binary upload at `POST /api/jobs` with `.exe` and size validation
- Job list/details pages with live status polling
- Download endpoint for completed outputs at `GET /api/jobs/:id/download`
- JSON report export endpoint at `GET /api/jobs/:id/report`
- Prototype job state simulation from `queued` to `processing` to `completed`

## Authentication Design

Auth is implemented without third-party auth libraries.

- JWT: HMAC-signed with HS256 and a 7-day TTL
- Passwords: PBKDF2 with per-user salt
- Cookie flags:
  - `httpOnly: true`
  - `sameSite: strict`
  - `path: /`
  - `secure: true` in production
- `JWT_SECRET` is required in production environments
- Auth routes have basic per-IP rate limiting

## API Endpoints

### Auth

1. `POST /api/auth/register`

Creates a user in MongoDB and sets the auth cookie.

2. `POST /api/auth/login`

Validates credentials from MongoDB and sets the auth cookie.

3. `GET /api/auth/me`

Validates the session cookie and returns the current user payload.

4. `POST /api/auth/logout`

Clears the auth cookie.

### Account

1. `GET /api/account/profile`

Returns the profile of the authenticated user.

2. `PATCH /api/account/profile`

Updates full name and email in MongoDB.

3. `PATCH /api/account/password`

Updates password after current-password verification.

### Jobs

1. `GET /api/jobs`

Returns the current user's jobs from MongoDB.

2. `POST /api/jobs`

Accepts multipart upload field `binary`, stores the file on disk/volume, and creates a MongoDB job document.

3. `GET /api/jobs/:id`

Returns details for one job owned by the current user.

4. `GET /api/jobs/:id/download`

Downloads the output binary when a job is completed.

5. `GET /api/jobs/:id/report`

Downloads a JSON report for the selected job.

## Local Setup

From the repository root:

```bash
cd my-app
npm install
```

Create root `.env` in the repository root with this content:

```bash
JWT_SECRET=replace_with_long_random_secret
DEFAULT_ADMIN_EMAIL=admin@peekaboo.local
DEFAULT_ADMIN_PASSWORD=Admin@123456
DEFAULT_ADMIN_FULL_NAME=System Administrator
MONGO_INITDB_ROOT_USERNAME=admin
MONGO_INITDB_ROOT_PASSWORD=strongpassword123
MONGO_INITDB_DATABASE=peekaboo
MONGODB_DB_NAME=peekaboo
JOB_SIMULATION_ENABLED=true
ANALYSIS_ENGINE_URL=http://analysis-engine:8000
MONGODB_URI=mongodb://admin:strongpassword123@localhost:27017/peekaboo?authSource=admin
```

If you want to run the app outside Docker with `npm run dev`, optionally create `my-app/.env.local` with the same values.

Start the full stack from the repository root:

```bash
docker compose up --build
```

Open `http://localhost:3000`.

## Scripts

Run inside `my-app`:

- `npm run dev` - start development server
- `npm run build` - create production build
- `npm run start` - start production server
- `npm run lint` - run ESLint
- `npm run migrate:json-to-mongo` - import old local JSON users/jobs into MongoDB

## MongoDB Storage

MongoDB is now the primary application data store.

- `users` stores accounts, password hashes, roles, and profile data.
- `jobs` stores submitted analysis jobs, status, input path, output path, and timestamps.
- `artifacts` and `reports` are initialized for the future analysis engine.
- Uploaded binaries and output files are stored on disk/volumes, while their metadata is stored in MongoDB.

If you already have old JSON demo data in `my-app/data/`, run this once after MongoDB is available:

```bash
cd my-app
npm run migrate:json-to-mongo
```

## Docker Compose

From the repository root:

```bash
copy .env.example .env
docker compose up --build
```

This starts:

- `web`: the Next.js app container
- `mongodb`: the MongoDB database container
- Shared Docker volumes for uploaded binaries and generated outputs

The future `analysis-engine` container should join the same Compose network, read queued jobs from MongoDB, read uploaded files from the shared upload volume, write outputs to the shared output volume, and update job status in MongoDB.

See `docs/CONTAINER_ARCHITECTURE.md` for the detailed flow.

## Current Scope And Gaps

Implemented now:

- Authenticated dashboard and account management flows
- MongoDB-backed user and job persistence
- Job upload, job tracking, output download, and report download
- Admin and system pages for high-level operational visibility
- Prototype pipeline that simulates status progression and output generation

Not implemented yet:

- Real LLVM de-obfuscation backend execution
- Malware or sandbox analysis service integration
- Real analysis-engine Docker image
- Distributed queue or worker stack
- Advanced auditing and production-grade observability

## Security Notes

- `JWT_SECRET` must be set for production builds and runtime.
- MongoDB credentials must be changed before production/demo deployment.
- Current rate limiting is in-memory and instance-local; replace it with Redis or API-gateway limits for production.
- Keep runtime artifacts such as `.env`, `uploads/`, `outputs/`, and database volumes out of git.
