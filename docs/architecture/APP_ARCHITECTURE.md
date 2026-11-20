# PEEK-A-BOO Application Architecture

Complete guide to understanding how the PEEK-A-BOO web application works, from user requests to database operations.

## Table of Contents

1. [High-Level Overview](#high-level-overview)
2. [Request Flow](#request-flow)
3. [Authentication & Authorization](#authentication--authorization)
4. [Session Management](#session-management)
5. [File Upload Flow](#file-upload-flow)
6. [Job Processing](#job-processing)
7. [Data Models](#data-models)
8. [API Endpoints](#api-endpoints)
9. [Frontend Pages](#frontend-pages)
10. [Component Architecture](#component-architecture)

## High-Level Overview

PEEK-A-BOO is a web application for analyzing and de-obfuscating Windows PE (Portable Executable) binaries. The architecture follows the Next.js App Router pattern with:

- **Frontend**: React 19 components with Tailwind CSS styling
- **Backend**: Next.js API routes running on Node.js
- **Authentication**: JWT tokens stored in HTTP-only cookies
- **Data Storage**: MongoDB with GridFS for file storage
- **File Handling**: Binary uploads stored in MongoDB GridFS buckets

### Technology Stack

```
┌─────────────────────────────────────────────────┐
│          Web Browser (Client)                    │
│  - React 19 Components                          │
│  - Tailwind CSS Styling                         │
│  - Form Submissions & Polling                   │
└────────────────┬────────────────────────────────┘
                 │ HTTP/HTTPS
                 ↓
┌─────────────────────────────────────────────────┐
│      Next.js Application (Node.js)               │
│  ┌─────────────────────────────────────────┐    │
│  │  API Routes (Route Handlers)            │    │
│  │  - /api/auth/*                          │    │
│  │  - /api/jobs/*                          │    │
│  │  - /api/account/*                       │    │
│  └─────────────────────────────────────────┘    │
│  ┌─────────────────────────────────────────┐    │
│  │  Pages & Layouts                        │    │
│  │  - /login, /register                    │    │
│  │  - /dashboard/*                         │    │
│  └─────────────────────────────────────────┘    │
│  ┌─────────────────────────────────────────┐    │
│  │  Lib (Reusable Logic)                   │    │
│  │  - auth/                                │    │
│  │  - session/                             │    │
│  │  - database/                            │    │
│  │  - jobs/                                │    │
│  └─────────────────────────────────────────┘    │
└────────────────┬────────────────────────────────┘
                 │ TCP 27017
                 ↓
┌─────────────────────────────────────────────────┐
│        MongoDB Database (Docker)                 │
│  - Collections: users, credentials, jobs,       │
│    artifacts, reports                            │
│  - GridFS Buckets: uploads (files)              │
└─────────────────────────────────────────────────┘
```

## Request Flow

### Initial Page Load

```
1. User navigates to http://localhost:3000
                ↓
2. Next.js page.js executes
   - Reads auth_token cookie
   - Verifies JWT
                ↓
3. Decision:
   ├─ Valid JWT → Redirect to /dashboard
   └─ No JWT   → Redirect to /login
```

### Dashboard Access

```
1. User navigates to /dashboard
                ↓
2. dashboard/layout.js executes (Server Component)
   - Reads auth_token cookie
   - Calls getSessionUser()
   - Verifies JWT
                ↓
3. If valid:
   - Renders DashboardNav component
   - Renders requested page (jobs, artifacts, etc)
                ↓
4. If invalid:
   - Redirects to /login
```

## Authentication & Authorization

### Password Hashing (PBKDF2)

User passwords are never stored in plain text. Instead, they're hashed using PBKDF2-SHA256:

```javascript
// Hash Function
hashPassword("MyPassword123")
→ "pbkdf2$210000$<random-salt>$<hash>"

// Verify Function (timing-safe comparison)
verifyPassword("MyPassword123", storedHash)
→ Compares using crypto.timingSafeEqual() to prevent timing attacks
```

**Algorithm Details:**
- Iterations: 210,000 (OWASP-recommended)
- Algorithm: PBKDF2 with SHA-256
- Salt: 16 random bytes per user
- Hash Length: 32 bytes

### JWT Token Structure

```javascript
Header:
{
  "alg": "HS256",
  "typ": "JWT"
}

Payload:
{
  "id": "uuid-of-user",
  "email": "user@example.com",
  "fullName": "John Doe",
  "role": "user|admin",
  "iat": 1234567890,
  "exp": 1234654290  // 7 days from creation
}

Signature: HMAC-SHA256(header.payload, JWT_SECRET)
```

### Authentication Flow

```
User Registration:
  1. User fills registration form
  2. POST /api/auth/register
  3. Validate email format & password strength
  4. Check if email already exists in MongoDB
  5. Hash password using PBKDF2
  6. Create user document in MongoDB
  7. Sign JWT with user payload
  8. Set auth_token as HTTP-only cookie
  9. Return success
                ↓
User Login:
  1. User fills login form
  2. POST /api/auth/login
  3. Find user by email in MongoDB
  4. Verify password using verifyPassword()
  5. Sign new JWT
  6. Set auth_token as HTTP-only cookie
  7. Return success
                ↓
User Accessing Protected Route:
  1. Browser sends request with auth_token cookie
  2. Server reads cookie
  3. Verifies JWT signature using JWT_SECRET
  4. Extracts user from JWT payload
  5. Proceeds with request
```

### Role-Based Access

```javascript
// User model has a 'role' field
{
  id: "uuid",
  email: "admin@peekaboo.local",
  role: "admin"  // Can be "user" or "admin"
}

// Admin features:
- Access /dashboard/admin page
- View all users
- View all jobs
- System overview

// Regular users:
- Only see their own jobs
- Cannot access /dashboard/admin
```

## Session Management

### Session Flow

```
lib/session/index.js (getSessionUser)
        ↓
1. Read auth_token from cookies
2. If not found → return null
        ↓
3. Extract JWT payload
4. Verify signature using JWT_SECRET
5. Check expiration (exp claim)
        ↓
6. Return user object:
   {
     id: "user-uuid",
     email: "user@example.com",
     fullName: "User Name",
     role: "user|admin"
   }
```

### HTTP-Only Cookies

The application uses HTTP-only cookies for security:

```javascript
// Setting cookie in API response
response.cookies.set("auth_token", jwtToken, {
  httpOnly: true,      // Cannot be accessed by JavaScript
  secure: false,       // false for dev, true for HTTPS
  sameSite: "lax",     // CSRF protection
  maxAge: 604800       // 7 days in seconds
})

// Browser automatically sends cookie with requests
// JavaScript cannot access the token
```

## File Upload Flow

### GridFS Architecture

Instead of storing files on disk, PEEK-A-BOO uses MongoDB GridFS:

```
GridFS divides large files into 256KB chunks:

File in MongoDB:
┌─────────────────────────────┐
│  fs.files collection        │
├─────────────────────────────┤
│ _id: ObjectId              │ ← File ID
│ filename: "app-deobf.exe"  │
│ length: 5242880            │
│ metadata: { jobId, userId }│
└─────────────────────────────┘
         │
         ↓
┌─────────────────────────────┐
│  fs.chunks collection       │
├─────────────────────────────┤
│ files_id: ObjectId         │ ← Points to file
│ n: 0                       │ ← Chunk number
│ data: <BinData>            │ ← 256KB of data
│                            │
│ ... more chunks ...        │
└─────────────────────────────┘
```

### File Upload Process

```
User uploads file from /dashboard/new-analysis
              ↓
Browser submits multipart/form-data to POST /api/jobs
              ↓
Route Handler:
  1. Verify session (getSessionUser)
  2. Extract file from FormData
  3. Validate file type (.exe only)
  4. Validate file size (max 20MB)
  5. Convert to Buffer
              ↓
  6. Call saveInputFileForUser()
     ├─ Get GridFS bucket
     ├─ Create upload stream
     ├─ Write buffer to stream
     ├─ Wait for 'finish' event
     └─ Return file ObjectId
              ↓
  7. Create job document in MongoDB:
     {
       id: "job-uuid",
       userId: "user-uuid",
       originalFilename: "malware.exe",
       fileSizeBytes: 1024000,
       inputFileId: ObjectId("..."),  ← GridFS file ID
       status: "queued",
       createdAt: "2024-05-07..."
     }
              ↓
  8. Return job to client
```

## Job Processing

### Job Lifecycle Simulation

Jobs automatically progress through states (for demonstration):

```
Timeline:
┌──────────┬────────────┬──────────┐
│ 0-5 sec  │ 5-12 sec   │ 12+ sec  │
├──────────┼────────────┼──────────┤
│ QUEUED   │ PROCESSING │ COMPLETED│
└──────────┴────────────┴──────────┘

Code (in advanceJobStates):
  const elapsedMs = now - createdAtMs
  
  if (elapsedMs >= 12000) {
    status = "completed"
    ├─ Generate output artifact
    └─ Store in GridFS
  } else if (elapsedMs >= 5000) {
    status = "processing"
  } else {
    status = "queued"
  }
```

### Output Artifact Generation

```
When job.status becomes "completed":
              ↓
ensureOutputArtifact():
  1. Check if outputFileId already exists
  2. If exists → return (already processed)
              ↓
  3. Download input file from GridFS
  4. Apply "deobfuscation" (currently: copy input)
  5. Create output filename: "original-deobfuscated.exe"
  6. Upload to GridFS:
     {
       filename: "job-id-original-deobfuscated.exe",
       metadata: {
         jobId: "...",
         userId: "...",
         type: "output"
       }
     }
  7. Wait for upload to complete
  8. Store outputFileId in job document
              ↓
Job now shows download button
```

### Job Download Flow

```
User clicks "Download" on completed job
              ↓
GET /api/jobs/[id]/download
              ↓
Route Handler:
  1. Verify session
  2. Find job by ID and userId
  3. Verify job.status === "completed"
  4. Verify job.outputFileId exists
              ↓
  5. Open download stream from GridFS:
     bucket.openDownloadStream(outputFileId)
  6. Collect chunks from stream
  7. Combine chunks into single Buffer
  8. Send to browser with:
     - Content-Type: "application/octet-stream"
     - Content-Disposition: attachment (triggers download)
              ↓
Browser downloads file
```

## Data Models

### User Model

```javascript
{
  _id: ObjectId,          // MongoDB ID
  id: "uuid",             // Application ID
  email: "user@example.com",
  fullName: "John Doe",
  role: "user",           // "user" or "admin"
  createdAt: "2024-05-07T12:00:00Z"
}

// Indexes:
// - Unique on id
// - Unique on email
```

### Credentials Model

```javascript
{
  _id: ObjectId,
  userId: "uuid",         // References users.id
  passwordHash: "pbkdf2$210000$salt$hash",
  createdAt: "2024-05-07T12:00:00Z",
  updatedAt: "2024-05-07T12:00:00Z"
}

// Indexes:
// - Unique on userId
```

### Job Model

```javascript
{
  _id: ObjectId,          // MongoDB ID
  id: "uuid",             // Application ID
  userId: "user-uuid",    // Owner of job
  originalFilename: "malware.exe",
  fileSizeBytes: 1024000,
  inputFileId: ObjectId, // GridFS file ID for input binary
  outputFileId: ObjectId | null, // GridFS file ID for output
  outputFilename: "malware-deobfuscated.exe" | null,
  status: "queued|processing|completed|failed",
  error: null,            // Error message if failed
  createdAt: "2024-05-07T12:00:00Z",
  updatedAt: "2024-05-07T12:05:00Z"
}

// Indexes:
// - Unique on id
// - Composite on (userId, createdAt) for fast user queries
// - Composite on (status, updatedAt) for status queries
```

### Artifact Model (Future)

```javascript
{
  _id: ObjectId,
  artifactId: "uuid",
  sha256: "hash...",
  fileSizeBytes: 1024000,
  fileType: "PE32",
  createdAt: "2024-05-07T12:00:00Z"
}

// Indexes:
// - Unique on sha256
```

### Report Model (Future)

```javascript
{
  _id: ObjectId,
  reportId: "uuid",
  artifactId: "artifact-uuid",
  version: 1,
  analysisResults: { ... },
  createdAt: "2024-05-07T12:00:00Z"
}

// Indexes:
// - Unique composite on (artifactId, version)
```

## API Endpoints

### Authentication Endpoints

```
POST /api/auth/register
  Request:
    { email, password, fullName }
  Response:
    { success: true }
  Errors:
    - 400: Invalid input
    - 409: Email already exists

POST /api/auth/login
  Request:
    { email, password }
  Response:
    { success: true }
  Sets: auth_token cookie
  Errors:
    - 400: Invalid input
    - 401: Invalid credentials

POST /api/auth/logout
  Response:
    { success: true }
  Clears: auth_token cookie

GET /api/auth/me
  Response:
    { id, email, fullName, role }
  Errors:
    - 401: Unauthorized
```

### Jobs Endpoints

```
GET /api/jobs
  Response:
    { jobs: [ { id, status, filename, ... } ] }
  Auth: Required
  
POST /api/jobs
  Request:
    FormData with file field "binary"
  Response:
    { job: { id, status, filename, ... } }
  Auth: Required
  Errors:
    - 400: File type not .exe
    - 400: File too large (>20MB)

GET /api/jobs/[id]
  Response:
    { job: { id, status, ... } }
  Auth: Required (user-scoped)

GET /api/jobs/[id]/download
  Response:
    Binary file stream
  Auth: Required (user-scoped)
  Errors:
    - 409: Job not completed yet

GET /api/jobs/[id]/report
  Response:
    JSON report data
  Auth: Required (user-scoped)
  Errors:
    - 404: Report not found
```

### Account Endpoints

```
GET /api/account/profile
  Response:
    { id, email, fullName }
  Auth: Required

PATCH /api/account/profile
  Request:
    { fullName }
  Response:
    { success: true }
  Auth: Required

PATCH /api/account/password
  Request:
    { currentPassword, newPassword }
  Response:
    { success: true }
  Auth: Required
  Errors:
    - 400: Current password incorrect
```

## Frontend Pages

### Public Pages

```
/
  - Landing page
  - Shows links to login/register
  - Redirects to dashboard if authenticated

/login
  - Email & password form
  - Link to register page
  - Rate limiting: 5 attempts per 15 minutes

/register
  - Email, password, name form
  - Link to login page
  - Rate limiting: 3 registrations per hour
```

### Protected Dashboard Pages

```
/dashboard
  - Dashboard home
  - Shows quick stats

/dashboard/new-analysis
  - File upload interface
  - Upload .exe files
  - Validates file type & size

/dashboard/jobs
  - List all user's jobs
  - Shows status & progress
  - Real-time polling every 3 seconds

/dashboard/jobs/[id]
  - Job details
  - Download button (when completed)
  - Job status timeline

/dashboard/artifacts
  - List completed jobs with outputs
  - Download processed binaries
  - Export options

/dashboard/reports
  - List generated reports
  - View report details

/dashboard/reports/[id]
  - Detailed report view
  - Export report as JSON

/dashboard/settings
  - User settings overview

/dashboard/settings/profile
  - Update full name
  - Edit email

/dashboard/settings/password
  - Change password
  - Current password verification required

/dashboard/admin (Admin Only)
  - System statistics
  - All users list
  - All jobs overview

/dashboard/system (Admin Only)
  - System health
  - Database stats
  - Server info
```

## Component Architecture

### Server Components vs Client Components

```javascript
// Server Component (default in Next.js App Router)
export default function Page() {
  // Can access database, secrets, etc.
  // No JavaScript sent to browser
  // Perfect for data fetching
}

// Client Component
"use client"
export default function ClientPage() {
  const [data, setData] = useState(null)
  // Can use hooks, event handlers, etc.
  // JavaScript sent to browser
  // Used for interactivity
}
```

### Layout Hierarchy

```
app/layout.js (Root Layout)
├─ app/page.js (Home)
├─ app/login/page.js (Public)
├─ app/register/page.js (Public)
└─ app/dashboard/layout.js (Protected)
   ├─ DashboardNav (Navigation)
   ├─ app/dashboard/page.js
   ├─ app/dashboard/jobs/page.js
   ├─ app/dashboard/jobs/[id]/page.js
   └─ ... more pages
```

### Key Components

```javascript
// DashboardNav
- Sidebar/header navigation
- User dropdown menu
- Links to dashboard pages
- Admin section (if user.role === "admin")

// JobCard
- Job status indicator
- File name & size
- Progress bar
- Action buttons (view, download)

// FileUpload
- Drag & drop area
- File type validation
- Upload progress
- Success/error messages

// StatusBadge
- Visual status indicator
- Color-coded (queued, processing, completed, failed)
```

## Error Handling

### Error Types

```javascript
// Validation Error (400)
{ message: "Email format invalid" }

// Authentication Error (401)
{ message: "Invalid credentials" }

// Authorization Error (403)
{ message: "Access denied" }

// Not Found Error (404)
{ message: "Job not found" }

// Conflict Error (409)
{ message: "Email already exists" }

// Server Error (500)
{ message: "Internal server error" }
```

### Rate Limiting

```javascript
// lib/security/rate-limit.js
Limits:
- Login: 5 attempts per 15 minutes per IP
- Registration: 3 attempts per hour per IP
- API calls: General rate limiting on protected routes

Returns 429 (Too Many Requests) when exceeded
```

## Security Measures

```
1. Password Security:
   - PBKDF2 hashing with 210,000 iterations
   - Per-user salt (16 bytes)
   - Timing-safe comparison

2. Session Security:
   - HTTP-only cookies (no JavaScript access)
   - JWT expiration (7 days)
   - HMAC-SHA256 signature verification

3. API Security:
   - Session verification on every protected route
   - User-scoped data access (can't see other users' jobs)
   - Rate limiting on sensitive endpoints

4. Data Validation:
   - File type validation (.exe only)
   - File size validation (max 20MB)
   - Email format validation
   - Input sanitization

5. CSRF Protection:
   - SameSite cookies
   - Next.js built-in CSRF protection
```

## Performance Considerations

### Database Indexes

```javascript
// Fast user queries
db.users.createIndex({ id: 1 }, { unique: true })
db.users.createIndex({ email: 1 }, { unique: true })

// Fast job queries by user
db.jobs.createIndex({ userId: 1, createdAt: -1 })

// Fast job status updates
db.jobs.createIndex({ status: 1, updatedAt: -1 })
```

### Polling Strategy

```javascript
// Frontend polls every 3 seconds for job updates
useEffect(() => {
  const interval = setInterval(() => {
    fetch('/api/jobs')
      .then(r => r.json())
      .then(data => setJobs(data.jobs))
  }, 3000)
  
  return () => clearInterval(interval)
}, [])
```

### Caching

- Next.js automatically caches static pages
- Dashboard pages are dynamically rendered (uncached)
- API responses are not cached (always fresh)

## Future Enhancements

1. **Real Analysis Engine**: Connect to LLVM deobfuscator
2. **WebSocket Live Updates**: Replace polling with WebSocket
3. **Multi-File Jobs**: Support batch processing
4. **Advanced Reporting**: Detailed analysis results
5. **API Keys**: Machine-to-machine authentication
6. **Audit Logging**: Track all user actions
7. **Two-Factor Authentication**: Enhanced security
8. **Role-Based Permissions**: Fine-grained access control
