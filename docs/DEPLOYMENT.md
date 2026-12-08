# CI and deployment

## Required checks

CI runs the web lint, tests and build on Node 22, the Python engine tests, and a web container smoke check. The smoke check has no database, so it accepts HTTP 503 as evidence that the web process responds. The separate Selenium workflow starts the full Compose stack and requires a healthy database-backed response and running worker before using the browser.

Open a pull request and confirm both workflows pass. After merging, wait for the **push** runs of both workflows on the exact commit on main or master. A production deployment checks those two runs before publishing or contacting the VM. A tag pointing to an untested commit cannot deploy.

## Configure production once

- Use a Linux x86-64 VM with Docker and Docker Compose 2.24.4 or later. Give the SSH deployment user access to Docker and write access to the deployment directory.
- Configure the GitHub Actions production environment with four secrets. Set DEPLOY_HOST, DEPLOY_USER, DEPLOY_SSH_KEY, and DEPLOY_KNOWN_HOSTS. Verify the VM host key separately before using it for DEPLOY_KNOWN_HOSTS.
- Set DEPLOY_PATH only if the server uses a directory other than /opt/peekaboo.
- For an HTTPS deployment, point the public DNS name at the VM, open TCP ports 80 and 443, and set the repository variable PKB_DOMAIN. The workflow enables Caddy for that domain. Web port 3000 is bound to VM loopback. MongoDB and the engine are accessible on the internal Compose network.
- An existing installation can keep its server-side secret settings in .env. The deploy workflow updates the Compose file and release image variables. Keep the MongoDB, work, and secrets volumes across updates.

## Release and verify

1. From GitHub Actions, run Deploy with the deployment option off to verify GHCR publishing independently. Manual runs publish a tag based on the commit SHA.
2. Once CI and Selenium are green on the release commit, enable deployment for a manual run or push a v-prefixed release tag pointing to that commit.
3. Deploy pulls the tagged images, recreates services without building or pulling again, and verifies the engine, worker, database-backed web health, and public HTTPS health when configured.
4. Sign in to the deployed site and upload tests/binaries/stack_args.exe. Wait for Triage and Lift to complete, open an IR function, and download an artifact. This check exercises the worker and downloads behind the deployed proxy.

To roll back, redeploy a previously verified release commit and its matching image tag. Keep the data volumes in place. For a deploy failure, inspect web, analysis-engine, lift-worker, mongodb and, when enabled, Caddy logs. The init-secrets service prints the initial admin password on first boot, so keep its logs private.
