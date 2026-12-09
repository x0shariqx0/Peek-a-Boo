# Web and backend evaluation study guides

Study the project in the same order a user experiences it. These guides explain the current source code; they do not certify a running deployment or test result.

## Scope

Your topics are the React interface, Next.js application backend, authentication, authorization, MongoDB, GridFS, request security, progress and results presentation, account management, testing, and CI/CD. Analysis-engine algorithms and lifter internals are outside this series. The guides explain their web integration only: requests, authentication, status, errors, and stored outputs.

## Six-step route

| Step | Journey | Guide |
| --- | --- | --- |
| 1 | Start the application, initialize storage, open the website, understand routing and the proxy | [Start here](01-startup-and-first-request.md) |
| 2 | Submit registration, validate input, hash the password, save records, establish a session | [Registration](02-registration.md) |
| 3 | Log in, protect routes, check roles, refresh and revoke sessions | [Login and sessions](03-login-and-sessions.md) |
| 4 | Load the dashboard and history, select a file, validate and persist an upload, create a job | [Dashboard and uploads](04-dashboard-and-uploads.md) |
| 5 | Follow progress, read reports, download artifacts, change settings, use admin features, log out | [Results, settings, and logout](05-results-settings-and-logout.md) |
| 6 | Understand tests, GitHub Actions, images, release gates, VM deployment, HTTPS, and troubleshooting | [Testing, CI/CD, and deployment](06-testing-cicd-and-deployment.md) |

All six guides are available. Read them in order, and use the previous/next links to move through the flow. Each guide includes source links, function sequences, data handling, error cases, implementation limits, and evaluation questions. Step 6 ends with a complete demonstration route.

## How to use each guide

1. Read the flow before the code details.
2. Open each linked source file and locate the named function.
3. Identify the input, the next call, the data read or written, and the returned result.
4. Explain the flow aloud without reading.
5. Try the observation exercise and answer the checkpoint questions.

Distinguish three kinds of communication throughout:

- **HTTP:** browser to Next.js, or Next.js to another service.
- **Function call:** one server-side JavaScript function calling another in the same process.
- **Database operation:** the MongoDB driver sending commands to the database server.

Code excerpts may omit surrounding lines for teaching. File links point to the implementation to inspect in full. Keep [the existing walkthrough](../../WEB_BACKEND_WALKTHROUGH.md) as a separate scope and demo reference.
