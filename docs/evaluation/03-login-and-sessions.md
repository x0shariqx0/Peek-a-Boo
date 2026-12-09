# Step 3: Login, protected access, and session lifetime

[Index](README.md) | [Previous: registration](02-registration.md) | [Next: dashboard and uploads](04-dashboard-and-uploads.md)

## 1. The journey and source map

```text
LoginPage.handleAuthenticate()
  -> POST /api/auth/login
  -> proxy origin check
  -> client limits and validateJson(loginSchema)
  -> device/unknown-client failure-limit checks
  -> findUserByEmail()
  -> verifyPasswordAsync()
  -> issueSession()
  -> audit and set cookies
  -> router.replace("/dashboard")
  -> DashboardLayout.getSessionUser()
  -> resolveAccessToken()
  -> verifyJwt() + active session family + current user lookup
```

Open these sources as you follow the flow:

| Source | Functions to locate |
| --- | --- |
| [Login page](../../my-app/app/login/page.js) | `handleAuthenticate` |
| [Login route](../../my-app/app/api/auth/login/route.js) | `POST`, `blocked` |
| [Auth primitives](../../my-app/lib/auth/index.js) | `verifyPasswordAsync`, `signJwt`, `verifyJwt`, refresh/device helpers |
| [User store](../../my-app/lib/users/store.js) | `findUserByEmail`, `findUserById` |
| [Session library](../../my-app/lib/session/index.js) | `issueSession`, `resolveAccessToken`, `getSessionUser`, `getRequestUser` |
| [Session store](../../my-app/lib/auth/sessions.js) | `isFamilyActive`, `claimSessionForRotation`, `revokeFamily` |
| [Dashboard layout](../../my-app/app/dashboard/layout.js) | `DashboardLayout`, `currentPath` |
| [Refresh route](../../my-app/app/api/auth/refresh/route.js) | `rotate`, `GET`, `POST`, `safeNext` |
| [Client fetch helper](../../my-app/lib/api/fetcher.js) | `fetcher`, `refreshSession` |
| [Session keeper](../../my-app/app/dashboard/_components/session-keeper.js) | Timer and visibility effect |
| [Rate limiter](../../my-app/lib/security/rate-limit.js) | `clientIp`, `peekLimit`, `recordAttempt`, `enforceRateLimit` |

## 2. Form submission and credential lookup

The login form uses the same controlled-input pattern as registration. `handleAuthenticate()` prevents normal navigation, sets submission state, and posts `{ email, password }` as JSON. It handles a non-OK HTTP response separately from a network error and resets its loading state in `finally`.

The server validates `loginSchema`. The email is trimmed and lowercased. The password must be present and bounded; login does not reapply registration's eight-character minimum, because its job is to verify existing credentials.

`findUserByEmail()` ensures the default-admin initialization has been considered, queries `users` by normalized email, and queries `credentials` using the found user's ID. It returns an application-level object combining profile fields and the stored hash for internal verification.

```js
const user = await findUserByEmail(email);
const passwordOk = await verifyPasswordAsync(password, user?.passwordHash || "");
```

The verification helper parses the stored algorithm, iteration count, salt, and derived key, bounds acceptable iteration values, derives a candidate using PBKDF2, and compares equal-length buffers using `crypto.timingSafeEqual`.

An absent account still goes through a dummy-hash computation path. This reduces account-existence timing differences; it does not promise identical timing for every complete request. The response says `Invalid email or password` for either an unknown account or an incorrect password.

Successful login creates another session, not another user. Only selected public account fields go into the response.

## 3. Understand the login limits precisely

There are multiple buckets, not one permanent account lock:

| Mechanism | Behavior in current route |
| --- | --- |
| Recognized client-IP bucket | When address resolution is not `direct`, counts requests with a limit of 50 per ten minutes |
| Known-device failure bucket | Up to ten failed attempts per ten-minute window for the email/device key |
| Unknown-device client bucket | Up to ten failures per ten-minute window for the email/address classification |
| Unknown-client aggregate | Up to 100 failures per hour for an email among unknown clients |

`peekLimit()` checks without incrementing. `recordAttempt()` records failed credential checks. A successful login clears its specific client failure bucket; it does not simply erase every aggregate bucket.

The `pkb_device` cookie is signed, email-associated device metadata used to choose a failure bucket. It lasts up to 180 days and is scoped to `/api/auth`. It is issued on successful login when a suitable device cookie is absent. It is not an access token and never replaces the password check.

`clientIp()` trusts forwarded addresses only with a configured `TRUSTED_PROXY_COUNT`. Otherwise it returns `direct`, so clients may share the address portion of a bucket. Treating arbitrary forwarding headers as verified IPs would let a caller choose fresh buckets.

The limiter uses an in-memory map bounded to 20,000 keys, with expiry sweeping and dropping of older keys when needed. It is per process, so restarting or adding replicas changes effective enforcement. A distributed deployment would need a shared limiting strategy for globally consistent limits.

## 4. JWTs: structure, signing, and verification

The access token has three dot-separated segments:

```text
base64url(header).base64url(payload).base64url(signature)
```

The header uses `HS256` and type `JWT`. Signing computes an HMAC-SHA256 over the encoded header and payload using `JWT_SECRET`. The helper requires at least 32 characters in that secret.

The payload includes:

| Claim | Meaning |
| --- | --- |
| `sub` | Application user ID |
| `sid` | Session family ID |
| `iat` | Issuance time in Unix seconds |
| `exp` | Expiry in Unix seconds |
| Profile and role claims | Included at signing; current authoritative values are reloaded on access |

Base64url is encoding, not encryption. A token payload is not a safe place to hide a password. The signature detects unauthorized changes when correctly verified with the secret.

`verifyJwt()` checks the segment structure, expected algorithm/type, signature length and timing-safe comparison, parses the payload, and checks its numeric expiry. `resolveAccessToken()` then requires `sub` and `sid` and performs database checks. Primitive token verification is only one part of authentication.

Refresh tokens use a separate expected header type `Refresh` and have a `jti`. That helps keep refresh and access tokens from being interchangeable in the respective verifiers.

## 5. The session family connects short-lived tokens to revocation

`issueSession()` first signs a refresh token with a new `jti`. A fresh login uses that ID as its family ID; refresh continues the existing family. `createSessionRecord()` persists:

```js
{
  jti: "<refresh-token-id>",
  familyId: "<login-family-id>",
  userId: "<user-id>",
  ipAddress: "<client-classification>",
  userAgent: "<bounded-client-description>",
  revoked: false,
  createdAt: "<ISO timestamp>",
  expiresAt: "<ISO timestamp>"
}
```

The store saves identifiers and metadata, rather than a field containing the complete refresh token. Access tokens last 15 minutes; refresh tokens default to seven days. Each successful rotation creates a new refresh token with its default lifetime; do not describe the current implementation as a fixed seven-day maximum measured only from the initial login.

`isFamilyActive(familyId, userId)` looks for a matching unrevoked, unexpired record and confirms the user association. This supports database-backed revocation of access even before an access token's own expiry.

## 6. How cookies maintain the browser session

`setSessionCookies()` sets `auth_token` and, when provided, `refresh_token`. Cookie attributes are:

- `httpOnly: true`: ordinary browser scripts cannot read the cookie.
- `secure` in production: intended for secure transport; use the documented local development/localhost setup for local testing.
- `sameSite: "strict"`: restricts cross-site cookie sending.
- `path: "/"`: applies throughout the application.
- `maxAge`: matches each token's default lifetime.

HTTP-only does not mean the cookie is never sent by JavaScript-triggered requests: the browser can attach it automatically to matching requests. The frontend does not store these tokens in localStorage. LocalStorage in the theme code stores a visual preference, not authentication.

## 7. Protecting both pages and APIs

`DashboardLayout()` calls `getSessionUser()`, which reads the access cookie and delegates to:

```text
resolveAccessToken()
  -> verifyJwt()
  -> require user ID and session family ID
  -> isFamilyActive()
  -> findUserById()
  -> return current safe identity, including sid
```

The name, email, and role come from the current database record. Changing a role can therefore affect later requests without waiting for the old token to expire. Missing users, inactive families, and lookup failures do not yield an authenticated user.

If the layout cannot authenticate but a refresh cookie exists, it redirects once to a refresh URL carrying the intended dashboard path. A short-lived `pkb_refreshed` marker prevents an unsuccessful refresh redirect loop. Otherwise it goes to `/login`.

Protecting the layout is insufficient to protect APIs. A caller can request an API directly. Each applicable handler calls a session helper independently. `getRequestUser()` supports a request cookie or bearer token and is used by selected handlers, such as the stream and revoke-sessions endpoint. `getSessionUser()` reads server cookies. Do not assume every endpoint accepts both mechanisms.

Authentication answers who the caller is. Authorization later checks ownership or admin role. The fact that React hides an Admin link is presentation, not authorization.

## 8. Refresh: the detailed server flow

`POST /api/auth/refresh` delegates to `rotate(request)`:

```text
Read refresh_token cookie
  -> verifyRefreshToken()
  -> claimSessionForRotation(jti)
  -> confirm session belongs to payload.sub
  -> reload current user
  -> issueSession(..., familyId: old family)
  -> set replacement cookies
```

`claimSessionForRotation()` uses one `findOneAndUpdate` filtered by unrevoked and unexpired state. It marks the record revoked with reason `rotated` and returns its previous document. Only one caller can win that claim for the active record.

If another request has already rotated it, `rotate()` examines the old record. Within the 30-second grace period, with matching ownership and an active family, it returns a benign result to accommodate concurrency. That response does not independently manufacture another pair of tokens.

Reuse after the grace period can trigger `revokeFamily(..., "refresh_reuse")`, audit the event, and reject the session. It is treated as suspected reuse; it is not proof that a particular device was compromised.

Atomic claiming is narrower than a transaction covering the whole refresh. If issuance fails after claiming, the route can return an error after the old record was changed. Do not promise automatic rollback of every session operation.

The GET refresh handler supports navigation from an expired page load. It validates the return path through `safeNext()`, rejects unsafe schemes/path forms and control characters, and uses a relative 303 redirect. The normal browser-fetch refresh uses POST and returns JSON.

## 9. How the browser requests refresh

There are three complementary paths:

1. `SessionKeeper` attempts refresh every ten minutes while mounted and after returning to a tab following a sufficiently long break. Its effect cleans up the timer and visibility listener when unmounted.
2. The shared SWR `fetcher()` receives 401, tries refresh, and retries the original GET once if refresh succeeds.
3. A protected page load with expired access can follow the server-side refresh redirect described above.

`refreshSession()` shares one in-flight promise among concurrent calls within that browser module. It returns true on success, false for a 401-ended session, and null for network/server trouble. Those results distinguish a lost session from a transient failure.

The shared fetcher is not a global interceptor for all `fetch()` calls. Forms using direct fetch still contain their own response handling. Background timers can also be delayed by browsers; the design has fallback paths rather than guaranteeing no request ever encounters expiry.

## 10. Failure map and observation

| Condition | Expected handling |
| --- | --- |
| Invalid login fields | 400 validation response |
| Wrong password or unknown account | Generic 401 and failure counters |
| Applicable login bucket exhausted | 429 |
| Valid signature, revoked family | Not authenticated |
| Valid signature, deleted user | Not authenticated |
| Missing/invalid/expired refresh token | 401 from POST refresh and cookie clearing |
| Invalid return path | Safe dashboard fallback for refresh navigation |
| Session lookup/database failure | Access resolution returns no user; other route paths can return server errors |

Using a disposable account, inspect login and `/api/auth/me` in Network. Check cookie names/attributes without sharing values. Logout and confirm `/api/auth/me` no longer supplies an identity. To observe refresh without waiting 15 minutes, an already signed-in session can call the refresh endpoint through the same-origin application; understand that this rotates real session state.

## 11. Evaluation checkpoint

**Why keep sessions when using JWTs?** To support revocation and current-account checks before JWT expiry.

**Can someone edit role in a token?** Editing invalidates its signature; access resolution also loads the authoritative current role from MongoDB.

**Is a device cookie a second login?** No, it influences rate-limit buckets after its signature/account association is checked.

**Does logout only remove a cookie?** Normal logout also revokes the session family; its complete flow is in Step 5.

Explain `sub`, `sid`, `jti`, the two expiries, atomic rotation, the grace period, the three refresh paths, and the difference between route protection and ownership authorization.

### Rehearsal answer

> Login validates the request, checks failure limits, loads the profile and credential, and verifies the salted password hash. Success creates a refresh-session record and sets signed access and refresh tokens in HTTP-only cookies. Protected routes validate the access token, check its active session family, and reload the current user. Refresh atomically rotates the refresh record and continues the same family. This combines short-lived tokens with database-backed revocation.
