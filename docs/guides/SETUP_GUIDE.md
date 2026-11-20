# PEEK-A-BOO Setup Guide

Complete step-by-step guide to set up and run the PEEK-A-BOO web application with MongoDB.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js**: v18 or higher (tested with v24.13.0)
- **Docker**: Latest version (for MongoDB container)
- **npm**: Comes with Node.js

Verify installations:
```bash
node --version      # Should show v18+
npm --version       # Should show 9+
docker --version    # Should show Docker version 20+
```

## Project Structure

```
Final Year Project/
├── .env                          # Root environment variables used by Docker Compose
├── my-app/                       # Next.js application
│   ├── package.json
│   ├── app/                     # Next.js routes and pages
│   ├── lib/                     # Reusable business logic
│   ├── public/                  # Static assets
│   └── node_modules/
├── database/
│   ├── init/
│   │   └── 01-init.js          # MongoDB initialization script
└── docs/                        # Documentation
```

## Step 1: Clone/Setup Repository

If you haven't already, navigate to the project:
```bash
cd "Final Year Project"
```

## Step 2: Configure Environment Variables

### Root `.env` File

Edit or create `.env` in the project root:

```bash
# JWT Configuration
JWT_SECRET=super_secret_jwt_key_for_development_only_change_in_production

# Default Admin User
DEFAULT_ADMIN_EMAIL=admin@peekaboo.local
DEFAULT_ADMIN_PASSWORD=Admin@123456
DEFAULT_ADMIN_FULL_NAME=System Administrator

# MongoDB Configuration
MONGO_INITDB_ROOT_USERNAME=admin
MONGO_INITDB_ROOT_PASSWORD=strongpassword123
MONGO_INITDB_DATABASE=peekaboo
MONGODB_DB_NAME=peekaboo

# Application Configuration
JOB_SIMULATION_ENABLED=true
ANALYSIS_ENGINE_URL=http://analysis-engine:8000
MONGODB_URI=mongodb://admin:strongpassword123@localhost:27017/peekaboo?authSource=admin
```

**Important Note**: Do NOT use special characters in `MONGO_INITDB_ROOT_PASSWORD` (e.g., `!@#$%^&*`). MongoDB connection URIs don't handle them well.

### App `.env.local` File

Create `my-app/.env.local` with the same variables:

```bash
# JWT Configuration
JWT_SECRET=super_secret_jwt_key_for_development_only_change_in_production

# Default Admin User
DEFAULT_ADMIN_EMAIL=admin@peekaboo.local
DEFAULT_ADMIN_PASSWORD=Admin@123456
DEFAULT_ADMIN_FULL_NAME=System Administrator

# MongoDB Configuration (MUST match root .env)
MONGO_INITDB_ROOT_USERNAME=admin
MONGO_INITDB_ROOT_PASSWORD=strongpassword123
MONGO_INITDB_DATABASE=peekaboo
MONGODB_DB_NAME=peekaboo
MONGODB_URI=mongodb://admin:strongpassword123@localhost:27017/peekaboo?authSource=admin

# Application Configuration
JOB_SIMULATION_ENABLED=true
ANALYSIS_ENGINE_URL=http://analysis-engine:8000
```

**Why two .env files?**
- Root `.env`: Used for Docker containers
- `my-app/.env.local`: Used by Next.js development server (has priority over root)

## Step 3: Start the Full Stack

From the repository root, start the full application and database stack:

```bash
docker compose up --build
```

This starts both the `web` and `mongodb` services. The root compose file mounts `database/init/` into MongoDB, so the initialization script runs automatically on first startup.

Open `http://localhost:3000`.

## Step 5: Install Application Dependencies

Navigate to the app directory and install npm packages:

```bash
cd my-app
npm install
```

This installs all dependencies including:
- Next.js 16
- React 19
- MongoDB driver
- Tailwind CSS

## Step 6: Build the Application

Build the Next.js application to ensure there are no compilation errors:

```bash
npm run build
```

You should see:
```
✓ Compiled successfully
```

## Step 7: Start the Development Server

Start the Next.js development server:

```bash
npm run dev
```

You should see:
```
▲ Next.js 16.2.4 (Turbopack)
- Local:         http://localhost:3000
- Environments: .env.local
✓ Ready in 700ms
```

## Step 8: Access the Application

Open your browser and navigate to:

```
http://localhost:3000
```

## First Time Usage

### Create Admin Account (Automatic)

The app creates a default admin account on first load:
- **Email**: `admin@peekaboo.local`
- **Password**: `Admin@123456`

### Login

1. Click "Already have an account?" on the home page
2. Enter admin credentials
3. You'll be redirected to the dashboard

### Create a New Analysis Job

1. Click "New Analysis" in the dashboard
2. Upload a `.exe` file (Windows executable)
3. File will be stored in MongoDB GridFS
4. Watch the job progress:
   - **Queued**: Initial state
   - **Processing**: After 5 seconds
   - **Completed**: After 12 seconds
5. Download the processed file from "Artifacts & Downloads"

## Troubleshooting

### Issue: "Failed to create analysis job" Error

**Cause**: MongoDB connection failed
**Solution**:
1. Check the Docker Compose stack is running: `docker compose ps`
2. Verify the root `.env` file has correct credentials
3. Test connection: `docker exec peekaboo-mongodb mongosh -u admin -p strongpassword123 --authenticationDatabase admin peekaboo --quiet --eval "db.adminCommand('ping').ok"`

### Issue: "Authentication failed" Error

**Cause**: Password contains special characters or credentials mismatch
**Solution**:
1. Use only alphanumeric characters in passwords
2. Ensure `.env` has the correct MongoDB credentials
3. Restart the stack from the root compose file:
   ```bash
   docker compose down
   docker compose up --build
   ```

### Issue: Port 3000 Already in Use

**Cause**: Another application is using port 3000
**Solution**:
```bash
# Find process using port 3000
netstat -ano | findstr :3000

# Kill the process (replace PID with the process ID)
taskkill /PID <PID> /F
```

### Issue: Collections Not Created

**Cause**: Initialization script didn't run or MongoDB volume was not empty during first startup
**Solution**:
```bash
docker compose down -v
docker compose up --build
```

If you need a fresh database, remove the MongoDB data volume before restarting.

## Production Deployment

For production deployment with Docker Compose:

```bash
# Build and start all services
docker compose up --build -d

# View logs
docker compose logs -f

# Stop services
docker compose down
```

See `CONTAINER_ARCHITECTURE.md` for detailed deployment information.

## Environment Variables Reference

| Variable | Purpose | Example |
|----------|---------|---------|
| `JWT_SECRET` | Secret key for JWT signing | 32+ character random string |
| `MONGODB_URI` | MongoDB connection string | `mongodb://admin:pass@host:27017/db?authSource=admin` |
| `MONGO_INITDB_ROOT_USERNAME` | MongoDB root user | `admin` |
| `MONGO_INITDB_ROOT_PASSWORD` | MongoDB root password | `strongpassword123` |
| `MONGO_INITDB_DATABASE` | Initial database name | `peekaboo` |
| `MONGODB_DB_NAME` | Application database name | `peekaboo` |
| `DEFAULT_ADMIN_EMAIL` | Admin account email | `admin@peekaboo.local` |
| `DEFAULT_ADMIN_PASSWORD` | Admin account password | `Admin@123456` |
| `DEFAULT_ADMIN_FULL_NAME` | Admin display name | `System Administrator` |
| `JOB_SIMULATION_ENABLED` | Enable job status simulation | `true` or `false` |
| `ANALYSIS_ENGINE_URL` | Backend analysis service URL | `http://analysis-engine:8000` |

## Stopping the Application

### Stop Development Server
Press `Ctrl+C` in the terminal running `npm run dev`

### Stop MongoDB Container
```bash
docker stop peekaboo-mongodb
```

### Clean Up
```bash
# Remove all containers and volumes
docker compose down -v
```

## Next Steps

- Read [APP_ARCHITECTURE.md](APP_ARCHITECTURE.md) to understand how the application works
- Read [DATABASE.md](DATABASE.md) to understand MongoDB and GridFS setup
- Check [PROJECT_WALKTHROUGH.md](PROJECT_WALKTHROUGH.md) for detailed code walkthroughs
