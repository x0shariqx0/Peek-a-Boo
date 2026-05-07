# Project Walkthrough

Use this as the study map for PEEK-A-BOO. The code is split in a good way: routes live in `my-app/app/`, reusable logic lives in `my-app/lib/`, and persistent data now lives in MongoDB.

## 1. Big Picture

The current project is a web portal for a binary de-obfuscation workflow.

- Users register or log in.
- A secure cookie keeps the session.
- Authenticated users enter the dashboard.
- Users upload `.exe` files as analysis jobs.
- Users and jobs are stored in MongoDB.
- Jobs move through simulated statuses until the real analysis engine is connected.
- Completed jobs expose a copied output file and JSON report.
- Admin users can see high-level user and system views.

The real LLVM de-obfuscation backend is not wired in yet. Right now, the app proves the user journey, database structure, and container-ready architecture.

## 2. Request Flow

The app starts at `my-app/app/page.js`.

- If a valid `auth_token` cookie exists, the user is redirected to `/dashboard`.
- If not, the user is redirected to `/login`.

The dashboard shell is protected by `my-app/app/dashboard/layout.js`.

- It reads the cookie.
- It verifies the JWT.
- It redirects unauthenticated users back to `/login`.
- It renders `DashboardNav` and the selected dashboard page.

## 3. Auth Flow

Main files:

- `my-app/app/login/page.js`
- `my-app/app/register/page.js`
- `my-app/app/api/auth/login/route.js`
- `my-app/app/api/auth/register/route.js`
- `my-app/app/api/auth/logout/route.js`
- `my-app/app/api/auth/me/route.js`
- `my-app/lib/auth/index.js`
- `my-app/lib/database/mongodb.js`
- `my-app/lib/users/store.js`

What happens:

1. The login/register pages collect form input.
2. The pages call the matching API route.
3. The API route validates input and checks rate limits.
4. Passwords are hashed or verified through `lib/auth/index.js`.
5. User records are read/written through `lib/users/store.js`.
6. `lib/users/store.js` stores the records in the MongoDB `users` collection.
7. On success, the API signs a JWT and stores it in the `auth_token` cookie.

Important concept: the browser never needs to manually store the token because the server sets an HTTP-only cookie.

## 4. Session Flow

Main file:

- `my-app/lib/session/index.js`

This helper turns the cookie into a clean user object.

- It reads `auth_token`.
- It verifies the JWT.
- It returns `{ id, email, fullName, role }`.
- It returns `null` if the session is missing or invalid.

API routes use this helper when they need to know who is making the request.

## 5. Job Flow

Main files:

- `my-app/app/dashboard/new-analysis/page.js`
- `my-app/app/dashboard/jobs/page.js`
- `my-app/app/dashboard/jobs/[id]/page.js`
- `my-app/app/api/jobs/route.js`
- `my-app/app/api/jobs/[id]/route.js`
- `my-app/app/api/jobs/[id]/download/route.js`
- `my-app/app/api/jobs/[id]/report/route.js`
- `my-app/lib/database/mongodb.js`
- `my-app/lib/jobs/store.js`

What happens:

1. A user uploads an `.exe` from the New Analysis page.
2. `POST /api/jobs` checks the session.
3. The route validates file type and size.
4. The uploaded file is saved under `my-app/uploads/`.
5. A job record is saved in the MongoDB `jobs` collection.
6. Dashboard pages poll `/api/jobs` to show current status.
7. `lib/jobs/store.js` simulates status changes over time.
8. When complete, the app creates an output artifact under `my-app/outputs/`.
9. The user can download the output or export a JSON report.

Important concept: this is where the future LLVM backend will connect. Instead of the web app copying the file as a stub output, an analysis-engine container will process the uploaded binary and update the MongoDB job document.

## 6. Dashboard Pages

The dashboard pages are intentionally separated by user task.

- `dashboard/page.js`: overview and recent jobs.
- `dashboard/new-analysis/page.js`: upload a binary.
- `dashboard/jobs/page.js`: list submitted jobs.
- `dashboard/jobs/[id]/page.js`: inspect one job and download output.
- `dashboard/artifacts/page.js`: artifact-focused view of completed work.
- `dashboard/reports/page.js`: report list.
- `dashboard/reports/[id]/page.js`: report details.
- `dashboard/settings/page.js`: settings landing page.
- `dashboard/settings/profile/page.js`: edit profile.
- `dashboard/settings/password/page.js`: change password.
- `dashboard/help/page.js`: usage guidance.
- `dashboard/admin/page.js`: admin-only user/job summary.
- `dashboard/system/page.js`: admin-only operational summary.

The shared sidebar is `dashboard/_components/dashboard-nav.js`.

## 7. Data Storage

Current primary storage:

- MongoDB `users` collection
- MongoDB `jobs` collection
- MongoDB `artifacts` collection for future binary metadata
- MongoDB `reports` collection for future report persistence

Runtime file storage:

- `my-app/uploads/`
- `my-app/outputs/`

Uploaded binaries and generated outputs are runtime artifacts. They are stored on disk or Docker volumes, while their metadata is stored in MongoDB.

Legacy migration files:

- `my-app/data/users.json`
- `my-app/data/jobs.json`

If old JSON files exist, import them once with `npm run migrate:json-to-mongo`.

## 8. Where To Add Future Work

Use this rule of thumb:

- New page: add it under `my-app/app/`.
- New API endpoint: add it under `my-app/app/api/`.
- New auth logic: add it under `my-app/lib/auth/`.
- New database connection logic: add it under `my-app/lib/database/`.
- New user storage logic: add it under `my-app/lib/users/`.
- New job or artifact logic: add it under `my-app/lib/jobs/`.
- New session helper: add it under `my-app/lib/session/`.
- New security helper: add it under `my-app/lib/security/`.

## 9. Most Important Files To Explain In A Presentation

If you need to explain the project quickly, focus on these:

1. `my-app/app/dashboard/layout.js`
2. `my-app/lib/auth/index.js`
3. `my-app/lib/database/mongodb.js`
4. `my-app/lib/users/store.js`
5. `my-app/app/api/auth/login/route.js`
6. `my-app/app/api/jobs/route.js`
7. `my-app/lib/jobs/store.js`
8. `my-app/app/dashboard/new-analysis/page.js`

That set explains authentication, protected routing, MongoDB persistence, job creation, and the user interface.
