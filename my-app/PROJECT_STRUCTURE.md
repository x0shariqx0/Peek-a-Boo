# Project Structure Guide

This project keeps routing in `app/` and domain logic in `lib/`.

## Main folders
- `app/`: Next.js pages, layouts, and API routes.
- `lib/auth/`: Password hashing, JWT signing/verification, auth cookie helpers.
- `lib/users/`: User data store functions.
- `lib/jobs/`: Job data store and artifact helpers.
- `lib/session/`: Logged-in user resolution from cookies.
- `lib/security/`: Rate-limit logic for auth/API endpoints.
- `data/`: JSON persistence files (`users.json`, `jobs.json`).
- `uploads/`: Input binaries uploaded by users.
- `outputs/`: Generated job output artifacts.

## Compatibility layer
Legacy entry files still exist:
- `lib/auth.js`
- `lib/user-store.js`
- `lib/job-store.js`
- `lib/session.js`
- `lib/rate-limit.js`

They re-export from the new domain folders so existing imports keep working.

## Team rule for future changes
- New business logic goes inside domain folders in `lib/*`.
- Keep `app/*` focused on request/response and UI composition.
- If a file grows large, split by concern inside the same domain folder.
