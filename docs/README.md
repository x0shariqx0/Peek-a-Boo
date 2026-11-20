# 📚 Peek-a-Boo Documentation Portal

Welcome to the central documentation repository for **Peek-a-Boo**, a full-stack Windows PE binary analysis and de-obfuscation platform. This directory is organized into domain-specific subfolders to make studying, maintaining, and presenting the project intuitive and straightforward.

---

## 🗂️ Documentation Directory Structure

```text
docs/
├── architecture/                      # System Design, Components & Directory Mapping
│   ├── APP_ARCHITECTURE.md           # Full App Router architecture, request lifecycles & data flow
│   ├── CONTAINER_ARCHITECTURE.md     # Docker multi-container topology, networking & volumes
│   └── PROJECT_DIRECTORY_MAP.md      # Master reference mapping every file and folder in the repo
│
├── database/                          # Data Models, Storage & Schemas
│   └── DATABASE_ARCHITECTURE.md      # MongoDB collections, GridFS binary chunking & index designs
│
├── guides/                            # Developer Onboarding & User Workflows
│   ├── SETUP_GUIDE.md                # Environment configuration, prerequisites & local installation
│   └── PROJECT_WALKTHROUGH.md        # End-to-end user journey & binary analysis demonstration
│
└── presentation/                      # FYP Defense & Academic Evaluation Materials
    ├── BEFORE_AND_AFTER_CHANGES.md   # Detailed breakdown of system transformation & improvements
    └── DEFENSE_QA_CHEAT_SHEET.md     # Fast-reference technical justifications for defense examiners
```

---

## 🧭 Navigation & Recommended Reading Paths

### 🎓 1. For Final Year Project (FYP) Examiners & Evaluators
If you are evaluating this project's software engineering quality, security, and architectural rigor, start here:
1. [**Before & After Changes**](file:///c:/Users/shariq%20abbasi/Desktop/Final%20Year%20Project/docs/presentation/BEFORE_AND_AFTER_CHANGES.md) — Comprehensive audit comparing the prototype state with the modernized production system.
2. [**Application Architecture**](file:///c:/Users/shariq%20abbasi/Desktop/Final%20Year%20Project/docs/architecture/APP_ARCHITECTURE.md) — Layered design patterns, Next.js App Router boundaries, and API standardization.
3. [**Defense Q&A Cheat Sheet**](file:///c:/Users/shariq%20abbasi/Desktop/Final%20Year%20Project/docs/presentation/DEFENSE_QA_CHEAT_SHEET.md) — Architectural decisions (why SSE, why Zod, why Refresh Token Rotation).

### 🛠️ 2. For Developers & System Administrators
If you are setting up the platform, extending analysis features, or deploying containers:
1. [**Setup Guide**](file:///c:/Users/shariq%20abbasi/Desktop/Final%20Year%20Project/docs/guides/SETUP_GUIDE.md) — Step-by-step installation instructions for local development and Docker.
2. [**Project Directory Map**](file:///c:/Users/shariq%20abbasi/Desktop/Final%20Year%20Project/docs/architecture/PROJECT_DIRECTORY_MAP.md) — Complete inventory of services, directories, and files.
3. [**Database Architecture**](file:///c:/Users/shariq%20abbasi/Desktop/Final%20Year%20Project/docs/database/DATABASE_ARCHITECTURE.md) — GridFS bucket configuration, document models, and indexes.
4. [**Container Architecture**](file:///c:/Users/shariq%20abbasi/Desktop/Final%20Year%20Project/docs/architecture/CONTAINER_ARCHITECTURE.md) — Multi-container Docker networking and shared volume topologies.

### 🔍 3. For Demonstration & User Testing
If you are performing a live demonstration of the system:
1. [**Project Walkthrough**](file:///c:/Users/shariq%20abbasi/Desktop/Final%20Year%20Project/docs/guides/PROJECT_WALKTHROUGH.md) — Follow the user journey from registration and binary upload to real-time status inspection and report download.

---

## 📌 Document Summaries

| Folder | Document | Key Focus Areas |
| :--- | :--- | :--- |
| **`architecture/`** | [`APP_ARCHITECTURE.md`](file:///c:/Users/shariq%20abbasi/Desktop/Final%20Year%20Project/docs/architecture/APP_ARCHITECTURE.md) | Request flow, authentication cookies, data models, API endpoints, UI layout architecture. |
| **`architecture/`** | [`CONTAINER_ARCHITECTURE.md`](file:///c:/Users/shariq%20abbasi/Desktop/Final%20Year%20Project/docs/architecture/CONTAINER_ARCHITECTURE.md) | `web`, `mongodb`, and `analysis-engine` container coordination, volume mounts, and ports. |
| **`architecture/`** | [`PROJECT_DIRECTORY_MAP.md`](file:///c:/Users/shariq%20abbasi/Desktop/Final%20Year%20Project/docs/architecture/PROJECT_DIRECTORY_MAP.md) | Exhaustive directory tree explaining the specific role of every folder and source file. |
| **`database/`** | [`DATABASE_ARCHITECTURE.md`](file:///c:/Users/shariq%20abbasi/Desktop/Final%20Year%20Project/docs/database/DATABASE_ARCHITECTURE.md) | `users`, `jobs`, `sessions`, `audit_logs` collections, GridFS binary chunking, and index strategies. |
| **`guides/`** | [`SETUP_GUIDE.md`](file:///c:/Users/shariq%20abbasi/Desktop/Final%20Year%20Project/docs/guides/SETUP_GUIDE.md) | Prerequisites (Node, Docker), environment variables, troubleshooting, and start scripts. |
| **`guides/`** | [`PROJECT_WALKTHROUGH.md`](file:///c:/Users/shariq%20abbasi/Desktop/Final%20Year%20Project/docs/guides/PROJECT_WALKTHROUGH.md) | Step-by-step user walkthrough, test credentials, and binary analysis inspection. |
| **`presentation/`** | [`BEFORE_AND_AFTER_CHANGES.md`](file:///c:/Users/shariq%20abbasi/Desktop/Final%20Year%20Project/docs/presentation/BEFORE_AND_AFTER_CHANGES.md) | Comprehensive Before vs. After audit across all 8 software engineering areas with presentation talking points. |
| **`presentation/`** | [`DEFENSE_QA_CHEAT_SHEET.md`](file:///c:/Users/shariq%20abbasi/Desktop/Final%20Year%20Project/docs/presentation/DEFENSE_QA_CHEAT_SHEET.md) | Quick-fire defense answers justifying architectural and security choices to evaluators. |

