# Database Service

This folder contains the MongoDB service files used by the app.

MongoDB is now the primary data store for users and jobs. The root `docker-compose.yml` is the recommended way to run the full web + database stack.

## Setup

1. `cp .env.example .env`
2. Change `MONGO_INITDB_ROOT_PASSWORD` in `.env`
3. `docker compose up -d`
4. `docker compose ps`

## Data model bootstrap
The init script creates:
- `users`
- `jobs`
- `artifacts` (unique `sha256`)
- `reports`

## Notes

- Init scripts run only when `data/` is empty.
- For a fresh re-init, stop compose and remove `database/data/*`.
- Do not commit `.env` or `data/`.
