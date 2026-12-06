# Selenium end-to-end tests

Browser tests that drive a running Peek-a-Boo stack through headless Chrome, the way a user would. They cover
the public pages, sign-in, registration and sign-out, and a full analysis: upload `tests/binaries/stack_args.exe`,
wait for triage and the lift, open the IR workspace and download `clean.ll`.

| File | Tests |
|---|---|
| `test_auth.py` | landing page, dashboard needs sign-in, wrong credentials, admin sign-in and sign-out, registration |
| `test_analysis.py` | a non-PE upload is refused; upload, triage, lift, IR workspace (7 functions) and artifact download |
| `conftest.py` | the Chrome driver, the sign-in helper, screenshots of failed tests |

## Run locally

Start the stack first (from the repository root):

```bash
docker compose up -d
```

Then, in a Python 3.10+ environment:

```bash
pip install -r tests/e2e/requirements.txt
export PKB_URL=http://localhost:3000
export PKB_ADMIN_PASSWORD="$(docker compose exec -T web cat /run/pkb/admin_password)"
pytest tests/e2e -v
```

Selenium Manager (part of Selenium 4) finds Chrome, or downloads Chrome for Testing, and a matching chromedriver
on the first run, so nothing else needs installing.

| Variable | Default | Meaning |
|---|---|---|
| `PKB_URL` | `http://localhost:3000` | base URL of the web app |
| `PKB_ADMIN_EMAIL` | `admin@peekaboo.local` | admin account |
| `PKB_ADMIN_PASSWORD` | (required) | its password |
| `HEADED` | unset | `HEADED=1` shows the browser window |
| `CHROME_BIN` | unset | use this Chrome or Chromium binary |
| `PKB_LIFT_TIMEOUT_S` | `300` | how long to wait for triage and the lift |
| `PKB_SCREENSHOTS` | unset | a folder: save a screenshot at each checked step (report evidence) |

Run one file or one test:

```bash
pytest tests/e2e/test_auth.py -v
pytest tests/e2e -k upload -v
```

A failed test leaves a screenshot and the page source in `tests/e2e/artifacts/`.

The latest recorded run, with the test cases, results, defects found and screenshots, is in
[`test.md`](../../test.md).

## Notes

- The tests create data: each run registers one user (`e2e-…@example.com`) and adds one analysis job.
- The wrong-credentials test uses an unknown email, so the admin account's lockout counter is never touched.
- The session cookies are `Secure` in production. Browsers accept them on `http://localhost` but not on a plain
  HTTP address of another machine; test a remote server through HTTPS or an SSH tunnel.

## In CI

`.github/workflows/e2e.yml` builds the images, starts the stack on the runner, waits until `web` and the engine are
healthy, runs this suite and uploads the screenshots and container logs when something fails. It runs on pushes and
pull requests to `main`, every night at 03:00 UTC, and by hand from the Actions tab.
