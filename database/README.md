# Database Initialization

This folder contains the MongoDB initialization script used by the root Docker Compose stack.

The repository-level `docker-compose.yml` is the supported way to start the full web and database stack. It mounts the `database/init/` directory into the MongoDB container.

## What is included

- `database/init/01-init.js`: Creates collections and indexes for `users`, `credentials`, `jobs`, `artifacts`, and `reports`

## Notes

- The init script only runs on first MongoDB startup when the data directory is empty.
- To reinitialize the database, stop the containers and remove the MongoDB volume or data folder before restarting.
- Do not commit runtime database files or volumes.
