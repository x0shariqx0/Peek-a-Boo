# PEEK-A-BOO

Next.js app for your FYP with JWT-based authentication and protected dashboard access.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env.local` using `.env.example`:

```bash
JWT_SECRET=replace-with-a-long-random-secret
```

3. Run dev server:

```bash
npm run dev
```

## Auth Flow

- `POST /api/auth/register`: creates user and sets auth cookie.
- `POST /api/auth/login`: validates credentials and sets auth cookie.
- `POST /api/auth/logout`: clears auth cookie.
- `GET /api/auth/me`: returns current authenticated user.

## Storage

User accounts are stored in `data/users.json` (local file-based store for development).
