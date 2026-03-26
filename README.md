# PEEK-A-BOO

Automated LLVM-based framework for de-obfuscation of obfuscated PE binaries.

This repository currently contains the **web application layer** for the Final Year Project: a Next.js 16 portal with custom authentication and a protected dashboard UI for binary upload workflows.

## Project Snapshot

- Framework: Next.js (App Router), React 19
- Styling: Tailwind CSS v4
- Auth: Custom JWT + HTTP-only cookie
- User storage: Local JSON file (`my-app/data/users.json`)
- Job storage: Local JSON file (`my-app/data/jobs.json`)
- Runtime for auth/job routes: Node.js

## Repository Structure

```text
Final Year Project/
|-- README.md
`-- my-app/
    |-- app/
    |   |-- api/auth/
    |   |   |-- login/route.js
    |   |   |-- logout/route.js
    |   |   |-- me/route.js
    |   |   `-- register/route.js
    |   |-- api/jobs/
    |   |   |-- route.js
    |   |   |-- [id]/route.js
    |   |   `-- [id]/download/route.js
    |   |-- dashboard/
    |   |   |-- _components/dashboard-nav.js
    |   |   |-- help/page.js
    |   |   |-- jobs/page.js
    |   |   |-- jobs/[id]/page.js
    |   |   |-- new-analysis/page.js
    |   |   |-- settings/page.js
    |   |   |-- layout.js
    |   |   `-- page.js
    |   |-- login/
    |   `-- register/
    |-- lib/
    |   |-- auth.js
    |   |-- job-store.js
    |   |-- session.js
    |   `-- user-store.js
    |-- package.json
    `-- data/ (auto-created at runtime)
```

## Features Implemented

- User registration with server-side validation
- User login with credential verification
- Password hashing using PBKDF2 (`sha256`, 210000 iterations)
- Signed JWT session token stored in HTTP-only cookie (`auth_token`)
- Protected dashboard route with server-side guard
- Session introspection endpoint (`/api/auth/me`)
- Logout endpoint that clears auth cookie
- Dashboard navigation shell with multi-page workflow
- New dashboard routes: Overview, New Analysis, My Jobs, Job Details, Settings, Help
- Binary upload submission (`POST /api/jobs`) with `.exe` and size validation
- Job listing/details pages connected to live APIs with status polling
- Download endpoint for completed artifacts (`GET /api/jobs/:id/download`)

## Authentication Design

Auth is implemented without third-party auth libraries.

- Token: HMAC-signed JWT (`HS256`), 7-day TTL
- Cookie flags:
  - `httpOnly: true`
  - `sameSite: strict`
  - `path: /`
  - `secure: true` only in production
- Route protection:
  - `/` redirects to `/dashboard` for authenticated users, otherwise `/login`
  - `/dashboard` guarded in `app/dashboard/layout.js`

## API Endpoints

Auth endpoints are under `my-app/app/api/auth`, and job endpoints are under `my-app/app/api/jobs`.

1. `POST /api/auth/register`
- Creates a new user and sets auth cookie.
- Validates required fields, password length (`>= 8`), and password confirmation.
- Returns `201` with user data or error statuses (`400`, `409`).

2. `POST /api/auth/login`
- Validates credentials and sets auth cookie.
- Returns user object on success.
- Returns `400` for missing fields, `401` for invalid credentials.

3. `GET /api/auth/me`
- Reads and verifies session cookie.
- Returns authenticated user payload.
- Returns `401` when token is missing/invalid.

4. `POST /api/auth/logout`
- Clears auth cookie.
- Returns `{ success: true }`.

5. `GET /api/jobs`
- Returns current user's jobs.

6. `POST /api/jobs`
- Accepts multipart upload (`binary`) and creates a queued analysis job.

7. `GET /api/jobs/:id`
- Returns details for the current user's job.

8. `GET /api/jobs/:id/download`
- Downloads output binary when job is completed.

## Local Setup

From the repository root:

```bash
cd my-app
npm install
```

Create `my-app/.env.local`:

```bash
JWT_SECRET=Ye_hai_mery_fyp_ki_key
```

Run development server:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Available Scripts

Run these inside `my-app`:

- `npm run dev` - start development server
- `npm run build` - create production build
- `npm run start` - start production server
- `npm run lint` - run ESLint

## Deployment (Docker)

From the repository root:

```bash
cd my-app
docker compose up --build
```

## Current Scope and Gaps

Implemented now:

- Authentication and protected UI shell
- Frontend workflow pages with real upload/list/detail integration
- Prototype job pipeline with queued/processing/completed transitions
- Downloadable stub output artifact generation for completed jobs

Not implemented yet:

- LLVM-based de-obfuscation backend integration
- Malware/sandbox analysis services
- Database-backed user store (currently JSON file)

## Security Notes

- The default fallback secret in code is for development only. Always set `JWT_SECRET` in `.env.local` or production environment variables.
- Local JSON user storage is acceptable for prototype/demo usage only.
- For production, move to managed auth/session handling and persistent database storage.
