# Step 2: Registration, from form submission to a signed-in account

[Index](README.md) | [Previous: startup](01-startup-and-first-request.md) | [Next: login and sessions](03-login-and-sessions.md)

## 1. The complete journey

The starting point is an anonymous visitor on `/register`. The ending point is a new account with a session, redirected to `/dashboard`.

```text
RegisterPage form onSubmit
  -> handleRegister(event)
  -> POST /api/auth/register with JSON
  -> proxy API-origin check
  -> POST(request) in registration route
  -> client information and rate limit
  -> validateJson(request, registerSchema)
  -> email-based registration rate limit
  -> hashPasswordAsync(password)
  -> createUser({ fullName, email, passwordHash })
       -> ensureDefaultAdminUser()
       -> getCollection("users") and getCollection("credentials")
       -> users.insertOne(...)
       -> credentials.insertOne(...)
  -> issueSession(...)
       -> signRefreshToken(...)
       -> createSessionRecord(...)
       -> signAccessToken(...)
  -> logAuditEvent(...)
  -> apiSuccess({ user: publicFields }, 201)
  -> setSessionCookies(response, tokens)
  -> browser stores cookies
  -> router.replace("/dashboard")
```

Only the browser-to-API arrow is an HTTP call in the registration application flow. The route's calls into helper modules are normal JavaScript function calls. MongoDB operations use the driver's network connection.

## 2. Open these files in order

| Source | Find | Purpose |
| --- | --- | --- |
| [Registration page](../../my-app/app/register/page.js) | `RegisterPage`, `handleRegister` | Form and browser request |
| [Registration route](../../my-app/app/api/auth/register/route.js) | `POST` | Server orchestration |
| [Validation helper](../../my-app/lib/api/validation.js) | `validateJson`, `readBoundedText` | Bounded JSON parsing and schema checks |
| [Schemas](../../my-app/lib/api/schemas.js) | `registerSchema` | Field rules |
| [Authentication primitives](../../my-app/lib/auth/index.js) | `hashPasswordAsync` | Password hashing |
| [User store](../../my-app/lib/users/store.js) | `createUser`, `ensureDefaultAdminUserOnce` | Profile and credential persistence |
| [Database helper](../../my-app/lib/database/mongodb.js) | `getCollection`, `getDb` | Connection and collections |
| [Session library](../../my-app/lib/session/index.js) | `issueSession`, `setSessionCookies` | Session creation and cookies |
| [Session store](../../my-app/lib/auth/sessions.js) | `createSessionRecord` | Persist refresh-session metadata |
| [Response helper](../../my-app/lib/api/response.js) | `apiSuccess`, `apiError` | Response shape |
| [Audit logger](../../my-app/lib/security/audit-logger.js) | `logAuditEvent` | Structured audit records |

## 3. React state and the form event

The page has a `"use client"` boundary because it uses state, browser form events, navigation, and notifications.

```js
const [email, setEmail] = useState("");
```

`email` is the current state value. `setEmail` schedules an update and a render. An input binds both directions:

```jsx
value={email}
onChange={(e) => setEmail(e.target.value)}
```

This is a controlled input: React state supplies the displayed value. Similar state tracks the name, password, confirmation, error, and submission status.

The button is `type="submit"`, and the form has `onSubmit={handleRegister}`. Submitting invokes that function whether the user clicks the button or submits through the keyboard.

```js
e.preventDefault();
setError("");
```

`preventDefault()` stops the browser's normal form navigation. The handler then checks password equality. A mismatch updates the inline error and displays a toast, with no API request.

HTML also supplies `required`, email type checking, and password `minLength`. These improve feedback; they are not the server's security boundary.

`isSubmitting` disables the button and changes its text while the request is pending. `finally` resets it after either success or failure.

## 4. The request and response are separate objects

The page sends:

```js
await fetch("/api/auth/register", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ fullName, email, password, confirmPassword }),
});
```

The URL is relative, so it targets this site's server. `JSON.stringify` serializes an object to text. The server later parses that text back into data.

The password is sent to the application for hashing. JSON serialization is not encryption; HTTPS supplies transport encryption in the production deployment.

`fetch` resolves to a response even for ordinary HTTP errors such as 400 or 409. Therefore the page checks `response.ok`, rather than assuming entering `try` means success. Network failures instead reach `catch`.

`await response.json()` reads and parses the returned JSON body. Request data and response data are different: the server must not echo the submitted password back.

## 5. Before creating any account: request protection

As described in Step 1, `proxy.js` checks the browser-origin metadata for a state-changing API request. Rejection ends the flow with 403 before the handler proceeds.

The route declares `runtime = "nodejs"`, appropriate for its Node cryptography and database usage.

`extractClientInfo(request)` gathers an address classification, a bounded user-agent string, and separately labeled untrusted forwarding data where applicable. With no configured trusted proxy, the address helper returns `direct`; it does not trust arbitrary client-supplied IP headers.

Registration first applies a client bucket with 30 attempts per ten minutes. This occurs before hashing. After schema validation, a second bucket uses the normalized email as an extra key, with five attempts per hour. The generic limiter also incorporates its address classification into the bucket key; the extra email key is not a globally distributed account counter.

Limits return 429 with retry/rate-limit headers. The limiter is a bounded in-process map, not MongoDB or Redis. Its limits reset with process state and are not centrally synchronized across replicas.

## 6. JSON parsing and Zod validation

`validateJson(request, registerSchema)` first bounds the incoming body to 16 KiB. It checks the declared length and also counts streamed bytes, so merely omitting the length header does not remove that helper's bound.

Then:

```js
body = JSON.parse(text);
const result = schema.safeParse(body);
```

JSON parsing checks syntax. Zod checks the data's structure and field rules. These are different jobs.

| Field | Server rule |
| --- | --- |
| `fullName` | String, trimmed, 1 to 100 characters |
| `email` | String, trimmed, email format, at most 254 characters, normalized lowercase |
| `password` | String, 8 to 128 characters |
| `confirmPassword` | Required bounded string; equality checked by `.refine()` |

The route uses `validation.data`, which contains validated/transformed values, instead of going back to untrusted raw JSON.

The `.refine()` error is attached to `confirmPassword`. Validation errors can include field paths and messages for the caller. `confirmPassword` is not persisted; it has served its purpose after equality validation.

## 7. Password hashing in detail

```js
const passwordHash = await hashPasswordAsync(password);
```

The helper generates a random 16-byte salt and computes PBKDF2-SHA256 using 210,000 iterations and a 32-byte derived key. Salt and result are represented in hexadecimal in the stored string:

```text
pbkdf2$210000$<salt>$<derived-key>
```

The salt is stored with the hash because verification needs it. It is not a second secret password. Its purpose is to make equal passwords produce different stored results and defeat reusable precomputed work across accounts.

PBKDF2's work factor makes guessing expensive. Hashing is not reversible encryption; the application verifies a guess by repeating the computation.

The asynchronous helper uses promisified `crypto.pbkdf2`, which performs the derivation through Node's libuv worker pool. `await` pauses this handler's progress while allowing the event loop to handle other work. Heavy hashing still uses resources, explaining the earlier rate limit.

## 8. Creating the two account records

`createUser()` ensures the default admin has been considered, obtains collection handles, normalizes the email, generates a UUID, and prepares timestamps.

Illustrative records, with placeholders rather than real data:

```js
// users
{
  id: "<application-user-uuid>",
  fullName: "Example Student",
  email: "student@example.com",
  role: "user",
  createdAt: "<ISO timestamp>",
  updatedAt: "<ISO timestamp>"
}
```

```js
// credentials
{
  userId: "<same-application-user-uuid>",
  passwordHash: "pbkdf2$210000$<salt>$<derived-key>",
  createdAt: "<ISO timestamp>"
}
```

MongoDB can also add its own `_id`. The application UUID in `id` is not the same field as MongoDB's `_id`. The relationship to credentials uses the application UUID.

The role is explicitly set to `user` by server code. Adding `role: "admin"` to a browser request does not make this function create an admin.

The store executes `users.insertOne(newUser)`, followed by `credentials.insertOne(newCredential)`. A unique-index violation has MongoDB error code 11000; the helper returns `null`, and the route responds 409.

These inserts are not a transaction. If the second operation fails after the first succeeds, partial data can remain. Likewise, a later session failure does not automatically undo a created account. Explain this limit honestly if asked about atomic registration.

### The default admin's separate path

`ensureDefaultAdminUser()` caches its initialization promise per process. If the configured initial password is missing, it does not seed an admin. Otherwise it checks the fixed seeded admin ID and the default email, then inserts the initial profile and credential as needed. It does not promote an arbitrary account merely because it owns the default email.

The Mongo initialization script prepares collections and indexes; this application function creates the website-admin record. Those are different initialization responsibilities.

## 9. Account creation also creates a session

`issueSession()` generates a refresh token with a new `jti`. For a new login/registration, that identifier also starts the session family. The store saves a record containing `jti`, `familyId`, `userId`, client metadata, expiry, and `revoked: false`.

The access token contains the user identifier and family identifier (`sub` and `sid`). The function returns tokens to server code, and `setSessionCookies()` puts them into response cookies.

| Cookie | Default lifetime | Purpose |
| --- | --- | --- |
| `auth_token` | 15 minutes | Access authentication |
| `refresh_token` | Seven days | Obtain replacement access/refresh tokens through rotation |

Both use HTTP-only cookies, strict SameSite policy, path `/`, and the Secure flag in production. The response's `Set-Cookie` headers cause browser storage; registration JavaScript does not need to read the token.

Same-origin `fetch` requests use the browser's default same-origin credentials behavior. The browser supplies matching cookies on later requests without manually adding a bearer token in this form.

JWTs and refresh rotation are studied fully in Step 3. For now, the key fact is that registration establishes the session before redirecting.

## 10. Auditing and returning the result

The success audit event is `AUTH_REGISTER_SUCCESS`. The audit helper tries to persist to `audit_logs` outside test mode and emits structured JSON to stdout. Database audit-write failures are caught and logged rather than deliberately failing the primary operation. Do not describe this as a guaranteed transactional audit trail.

Failure/conflict audits can use an email fingerprint instead of storing the submitted address directly. Passwords and raw token values are not fields in this registration audit event.

The route selects public user fields and calls `apiSuccess(..., 201)`. Its envelope includes:

```js
{
  success: true,
  user: { /* selected public fields, compatibility alias */ },
  data: { user: { /* same public data */ } },
  error: null,
  meta: { timestamp: "<timestamp>" }
}
```

The duplicate top-level data is deliberate backward compatibility in the helper. This is why some components read `data.user`, while others support `data.data.user` too.

The browser shows success and calls `router.replace("/dashboard")`. `replace` changes the current history entry rather than adding one as `push` would. The protected dashboard independently checks the newly supplied session.

## 11. Error map

| Trigger | Result |
| --- | --- |
| Passwords differ in the form | Local feedback, no request |
| Browser-origin rejection | 403 from proxy |
| Oversized JSON body | 413 from validation helper |
| Invalid JSON or schema | 400 |
| Client/email bucket exhausted | 429 |
| Existing unique email | 409 |
| Unexpected database/session error | Generic 500; server logs contain detail |
| Successful account and session | 201 plus cookies |

Some setup and limit/validation work occurs outside the route's main `try`; explain the explicit catch as covering the operations inside it, not as a universal catch for every line in the handler.

## 12. Observation and evaluation questions

In DevTools Network, register a disposable demo user only when you intend to create a real record. Observe the request fields, response status, and cookie attributes. Do not export credentials or token values into screenshots. Repeating the same normalized email should produce a conflict; that is database-backed uniqueness, not only a disabled form button.

**Why validate twice?** Browser checks help the user; server checks enforce acceptance rules against direct callers.

**Why separate credentials from profiles?** The data has different responsibilities. Separation helps prevent accidental disclosure, but server code must still explicitly select safe fields.

**Why not save the confirmation password?** It is an input consistency check, not an account attribute.

**Why automatically enter the dashboard?** The server creates a session and sets cookies during registration.

**Does a registration response contain the password hash?** The server's internal user object may carry it, but this route selects public fields for the response.

### Checkpoint

Explain without reading: the form event, the HTTP request, JSON parsing versus schema validation, hashing, the two inserts, the session record, cookie headers, and the dashboard redirect. Also identify the partial-write risk and distinguish the website-admin account from MongoDB's database account.

### Rehearsal answer

> The form sends JSON to our registration endpoint. After the proxy check, the handler limits attempts and validates a bounded body against a schema. It hashes the password using salted PBKDF2 and stores the profile and credential in separate MongoDB collections linked by a UUID. It then creates a refresh-session record, signs tokens, writes an audit event, and sets HTTP-only cookies on a 201 response. The frontend redirects to the dashboard, which validates that session independently.
