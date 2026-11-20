# 👁️ Peek-a-Boo Framework

> An automated, Dockerized framework for static analysis of Portable Executable (PE) binaries.

![Next.js](https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js)
![Python](https://img.shields.io/badge/Python-3.9+-blue?style=flat-square&logo=python)
![MongoDB](https://img.shields.io/badge/MongoDB-7.0-green?style=flat-square&logo=mongodb)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=flat-square&logo=docker)

Peek-a-Boo is a full-stack cybersecurity framework designed to streamline the static analysis of Windows executables. It combines a robust Python-based analysis engine with a sleek, premium Next.js web dashboard.

---

## ✨ Key Features

- **CAPA Integration:** Automatically identifies suspicious program behaviors and capabilities derived from the Mandiant CAPA framework.
- **Detect It Easy (DIE):** Determines compilers, linkers, and packers used to build the binary.
- **Automated Pipeline:** Upload a binary via the web dashboard, and the Python orchestrator handles deduplication, caching, and multi-stage analysis.
- **Premium Web Dashboard:** A secure, dark-themed Next.js App Router frontend with custom JWT authentication, protected routes, and real-time job polling.
- **Containerized Architecture:** Fully Dockerized for seamless deployment across development and production environments.

---

## 🏗️ Architecture

The framework is divided into two main microservices:

1. **Web Frontend (`/my-app`)**: A Next.js portal that handles user authentication, job submissions, and displaying rich JSON analysis reports.
2. **Analysis Engine (`/FYP_initial_analyzer`)**: A modular Python Flask API that orchestrates analysis tools (CAPA, DIE) in sequential stages.

```mermaid
graph LR
    User[User/Browser] -->|Upload PE| Web[Next.js Web Server]
    Web -->|Store Metadata| Mongo[(MongoDB)]
    Web -->|Base64 PE| Analyzer[Python Analysis Engine]
    Analyzer -->|Stage 1: CAPA/DIE| Tools[Analysis Tools]
    Tools -->|JSON Report| Analyzer
    Analyzer -->|Cache Results| Analyzer
    Analyzer -->|Return Report| Web
```

---

## 🚀 Quick Start

The entire stack is containerized using Docker Compose.

### 1. Clone & Configure
```bash
# Clone the repository
git clone https://github.com/x0shariqx0/Peek-a-Boo.git
cd Peek-a-Boo

# Set up environment variables
copy .env.example .env
```

### 2. Build & Run
```bash
docker compose up --build -d
```

### 3. Access the Dashboard
Open your browser and navigate to:
**http://localhost:3000**

*Default Admin Credentials (defined in `.env`):*
- **Email:** `admin@peekaboo.local`
- **Password:** `Admin@123456`

---

## 📚 Documentation Portal

For deep architectural details, setup guides, and presentation materials, explore the organized [Documentation Portal](./docs/README.md):

- 🎓 **FYP Presentation & Defense**:
  - [Before & After Changes Transformation Report](./docs/presentation/BEFORE_AND_AFTER_CHANGES.md)
  - [Defense & Viva Q&A Cheat Sheet](./docs/presentation/DEFENSE_QA_CHEAT_SHEET.md)
- 🏗️ **Architecture & Design**:
  - [Application Architecture Guide](./docs/architecture/APP_ARCHITECTURE.md)
  - [Container & Docker Topology](./docs/architecture/CONTAINER_ARCHITECTURE.md)
  - [Master Codebase Directory Map](./docs/architecture/PROJECT_DIRECTORY_MAP.md)
- 💾 **Database & Storage**:
  - [MongoDB & GridFS Storage Architecture](./docs/database/DATABASE_ARCHITECTURE.md)
- 📖 **Guides & Walkthroughs**:
  - [System Setup & Installation Guide](./docs/guides/SETUP_GUIDE.md)
  - [User Journey & End-to-End Walkthrough](./docs/guides/PROJECT_WALKTHROUGH.md)
  - [Analysis Engine Documentation](./FYP_initial_analyzer/docs/README.md)

---

## 🛠️ Development

If you want to develop the Next.js frontend locally with hot-reloading:

1. Start the database and backend in Docker:
   ```bash
   docker compose up mongodb analysis-engine -d
   ```
2. Install Node dependencies and start the frontend:
   ```bash
   cd my-app
   npm install
   npm run dev
   ```

---
*Developed as a Final Year Project (FYP).*
