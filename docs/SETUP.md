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
├── .env                          # Root environment variables
├── my-app/                       # Next.js application
│   ├── .env.local               # App-specific environment variables
│   ├── package.json
│   ├── app/                     # Next.js routes and pages
│   ├── lib/                     # Reusable business logic
│   ├── public/                  # Static assets
│   └── node_modules/
├── database/
│   ├── init/
│   │   └── 01-init.js          # MongoDB initialization script
│   └── .env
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

## Step 3: Start MongoDB Container

Start a MongoDB container with Docker:

```bash
docker run --rm -d \
  --name peekaboo-mongodb \
  -p 27017:27017 \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=strongpassword123 \
  -e MONGO_INITDB_DATABASE=peekaboo \
  mongo:7
```

Verify MongoDB is running:
```bash
docker ps
```

You should see `peekaboo-mongodb` in the list with port `27017` exposed.

### Test MongoDB Connection

```bash
docker exec peekaboo-mongodb mongosh -u admin -p strongpassword123 --authenticationDatabase admin peekaboo --quiet --eval "db.getCollectionNames()"
```

## Step 4: Initialize MongoDB Collections

Copy the initialization script to the container:
```bash
docker cp database/init/01-init.js peekaboo-mongodb:/tmp/init.js
```

Run the initialization script:
```bash
docker exec peekaboo-mongodb mongosh -u admin -p strongpassword123 --authenticationDatabase admin /tmp/init.js
```

Verify collections were created:
```bash
docker exec peekaboo-mongodb mongosh -u admin -p strongpassword123 --authenticationDatabase admin peekaboo --quiet --eval "db.getCollectionNames()"
```

Expected output:
```
[ 'credentials', 'jobs', 'users', 'artifacts', 'reports' ]
```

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
1. Check MongoDB container is running: `docker ps`
2. Verify `.env.local` has correct credentials
3. Test connection: `docker exec peekaboo-mongodb mongosh -u admin -p strongpassword123 --authenticationDatabase admin peekaboo --quiet --eval "db.adminCommand('ping').ok"`

### Issue: "Authentication failed" Error

**Cause**: Password contains special characters or credentials mismatch
**Solution**:
1. Use only alphanumeric characters in passwords
2. Ensure both `.env` and `.env.local` have matching credentials
3. Restart MongoDB: 
   ```bash
   docker stop peekaboo-mongodb
   docker run --rm -d --name peekaboo-mongodb -p 27017:27017 -e MONGO_INITDB_ROOT_USERNAME=admin -e MONGO_INITDB_ROOT_PASSWORD=strongpassword123 -e MONGO_INITDB_DATABASE=peekaboo mongo:7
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

**Cause**: Initialization script didn't run
**Solution**:
```bash
# Run initialization manually
docker exec peekaboo-mongodb mongosh -u admin -p strongpassword123 --authenticationDatabase admin /tmp/init.js
```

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
