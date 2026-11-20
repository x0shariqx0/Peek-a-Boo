# Container Architecture

The target architecture is three cooperating containers:

- `web`: Next.js app for UI, auth, uploads, downloads, and API routes.
- `mongodb`: primary database for users, jobs, artifact metadata, and report metadata.
- `analysis-engine`: future LLVM-based worker that performs the real de-obfuscation.

## Current Implementation

Implemented now:

- `web` container image from `my-app/Dockerfile`.
- `mongodb` container image from the official `mongo:7` image.
- MongoDB-backed `users` and `jobs` stores.
- Shared upload/output volumes for binary files.
- Prototype job simulation in the web app.

Not implemented yet:

- Real `analysis-engine` image.
- Worker API or worker polling loop.
- Real LLVM de-obfuscation execution.

## Runtime Flow

1. User opens the web app in the browser.
2. User registers or logs in.
3. Web app writes/reads user records from MongoDB.
4. User uploads an `.exe` file.
5. Web app saves the uploaded binary to the shared `uploads` volume.
6. Web app creates a job document in MongoDB with status `queued`.
7. Dashboard pages poll the web API for job status.
8. For now, the web app simulates job progress.
9. In the future, the analysis engine will pick up queued jobs from MongoDB.
10. The analysis engine will read input files from the shared `uploads` volume.
11. The analysis engine will write de-obfuscated outputs to the shared `outputs` volume.
12. The analysis engine will update the job document in MongoDB.
13. The web app will show the updated status and allow downloads.

## Why MongoDB Is Primary

MongoDB stores the durable application state:

- Users
- Password hashes
- Roles
- Job metadata
- Job status
- File paths
- Future artifact metadata
- Future report metadata

The binary files themselves are still kept in Docker volumes because PE files and generated executables are better treated as file artifacts. MongoDB stores where those files are and what state they are in.

## Important Environment Variables

- `MONGODB_URI`: connection string used by the web app.
- `MONGODB_DB_NAME`: database name, default `peekaboo`.
- `JWT_SECRET`: required for signing auth tokens.
- `JOB_SIMULATION_ENABLED`: keep `true` while no real worker exists.
- `ANALYSIS_ENGINE_URL`: reserved for the future analysis engine.

When the real analysis engine is ready, set:

```bash
JOB_SIMULATION_ENABLED=false
```

That makes MongoDB job status controlled by the worker instead of the web prototype simulation.

## Future Analysis Engine Service

When the engine exists, add a third service to `docker-compose.yml`:

```yaml
analysis-engine:
  build:
    context: ./analysis-engine
  image: peekaboo-analysis-engine
  environment:
    MONGODB_URI: mongodb://admin:change_me_strong_password@mongodb:27017/peekaboo?authSource=admin
    MONGODB_DB_NAME: peekaboo
    UPLOADS_DIR: /app/uploads
    OUTPUTS_DIR: /app/outputs
  depends_on:
    mongodb:
      condition: service_healthy
  volumes:
    - uploads:/app/uploads
    - outputs:/app/outputs
```

The engine can either poll MongoDB for queued jobs or expose an internal API that the web app calls. For this project, polling MongoDB is usually simpler and easier to explain.
