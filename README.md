# TRIDENT — Supply Chain Enterprise ERP (Frontend UI)

Enterprise **Procure-to-Pay (P2P)**, **Quality Assurance (ISO 2859-1 AQL / NCR-8D)**, and **Financial Treasury** web application built with **React 18**, **TypeScript**, **Vite**, **Tailwind CSS**, **Radix UI**, **TanStack Query / Table**, **React Hook Form + Zod**, **Stripe Elements**, and **Zustand**.

This project uses a **polyrepo architecture** paired 1:1 with the Spring Boot 3.3.5 modular backend:

- **Frontend UI Repository (this repo):** [SyncopeSDBIS/trident_p2p__supply_chain_and_vendor_management_system](https://github.com/SyncopeSDBIS/trident_p2p__supply_chain_and_vendor_management_system)
- **Backend API Repository:** [SyncopeSDBIS/supply_chain_and_vendor_management_system](https://github.com/SyncopeSDBIS/supply_chain_and_vendor_management_system)
- **Frontend ↔ Backend Integration Blueprint (RO):** [FRONTEND_BACKEND_INTEGRATION_GUIDE.md](FRONTEND_BACKEND_INTEGRATION_GUIDE.md)

---

## Table of Contents

1. [Application Screenshots](#1-application-screenshots)
2. [Polyrepo Architecture & Communication](#2-polyrepo-architecture--communication)
3. [Prerequisites](#3-prerequisites)
4. [Cloning Both Repositories (Polyrepo Setup)](#4-cloning-both-repositories-polyrepo-setup)
5. [Environment Configuration & Stripe Test Mode](#5-environment-configuration--stripe-test-mode)
6. [Running the Application (Backend + Frontend)](#6-running-the-application-backend--frontend)
   - [Option A: One-Command Full-Stack Launch (Docker + Vite) — Recommended](#option-a-one-command-full-stack-launch-docker--vite--recommended)
   - [Option B: Hybrid Dev Mode (Docker DB/RabbitMQ + Local Java & Vite)](#option-b-hybrid-dev-mode-docker-dbrabbitmq--local-java--vite)
   - [Option C: Local PostgreSQL + Local Backend & Frontend](#option-c-local-postgresql--local-backend--frontend)
   - [Option D: Fast In-Memory H2 Mode (No Docker / No PostgreSQL)](#option-d-fast-in-memory-h2-mode-no-docker--no-postgresql)
   - [Running the Frontend Standalone](#running-the-frontend-standalone)
7. [Service URLs & Infrastructure Credentials](#7-service-urls--infrastructure-credentials)
8. [Authentication, Demo Accounts & RBAC Roles](#8-authentication-demo-accounts--rbac-roles)
9. [Key ERP Features & End-to-End Workflows](#9-key-erp-features--end-to-end-workflows)
10. [NPM Scripts, Build & Testing](#10-npm-scripts-build--testing)
11. [Frontend Project Structure](#11-frontend-project-structure)
12. [Troubleshooting](#12-troubleshooting)

---

## 1. Application Screenshots

All screenshots below are captured directly from the live **TRIDENT ERP** application connected to the Spring Boot backend, PostgreSQL database, and live official BNR/ECB FX feeds.

### Enterprise Login Portal (`/login`)
Adaptive light/dark authentication portal with the 5-act supply chain motion graphic, persistent session (`Keep me signed in`), and live environment telemetry.

![TRIDENT ERP — Enterprise Login Portal](docs/screenshots/01-login-portal.png)

### Operational Command Center (`/`)
Role-aware workspace overview with live BNR FX-normalized committed PO volume, Pending PO Approvals, 3-Way Match Queue, NCR-8D exception alerts, and authorized ERP modules.

![TRIDENT ERP — Operational Command Center](docs/screenshots/02-command-center.png)

### Control Tower Executive Dashboard (`/dashboard`)
Live database telemetry with official BNR/ECB FX normalization (`RON`/`EUR`/`USD`/`GBP`/`CHF`), Orders vs. Settled Payments trend chart, actionable deep-linked Action Queue, and System Health.

![TRIDENT ERP — Control Tower Executive Dashboard](docs/screenshots/03-executive-dashboard.png)

### Purchase Orders Register (`/procurement/orders`)
Dynamic multi-currency P2P order ledger with per-column faceted filters, interactive status metadata popovers, slide-over inspection drawer, and lifecycle actions.

![TRIDENT ERP — Purchase Orders Register](docs/screenshots/04-purchase-orders.png)

### 3-Way Matching Reconciliation Wizard (`/finance/reconciliation-3way`)
Automated line-by-line variance verification across Purchase Order (PO), Goods Receipt (NIR), and Supplier Invoice with ±2% ex-VAT tolerance enforcement.

![TRIDENT ERP — 3-Way Matching Reconciliation Wizard](docs/screenshots/05-three-way-match.png)

### Approved Vendor List — Suppliers & Quality (`/quality/suppliers`)
Supplier master register with settlement IBAN, billing currency, monthly ISO quality scorecards, AVL qualification workflow, and master data management.

![TRIDENT ERP — Approved Vendor List](docs/screenshots/06-suppliers-avl.png)

### Spring Data REST HATEOAS Explorer (`/system/data-rest`)
Richardson Level 3 HAL/JSON hypermedia navigator for audit and resource inspection, featuring `_links` traversal, `/search` query builder, Copy as `cURL`, and live response diffing.

![TRIDENT ERP — Spring Data REST HATEOAS Explorer](docs/screenshots/07-data-rest-explorer.png)

### ERP Workflow & Reference Guide (`/system/help`)
Auto-updated living documentation powered by backend Java domain enums, live PostgreSQL state counts, interactive pipeline diagrams, and the complete 64-state dictionary.

![TRIDENT ERP — ERP Workflow & Reference Guide](docs/screenshots/08-workflow-help-center.png)

---

## 2. Polyrepo Architecture & Communication

Both repositories live as **sibling folders** inside a shared parent workspace directory:

```text
workspace/
├── supply_chain_and_vendor_management_system/               # Backend (Spring Boot 3.3.5, Java 21, PostgreSQL, RabbitMQ)
└── trident_p2p__supply_chain_and_vendor_management_system/  # Frontend (React 18, TypeScript, Vite)
```

```text
Browser (http://localhost:5173)
   │
   ├──► Vite Dev Server (:5173) ──► React 18 SPA (JWT Bearer + Silent Refresh)
   │        │
   │        └── Vite Proxy (/api/*, /api/data-rest/*, /actuator/health)
   │                 ▼
   └──► Spring Boot Backend (:8080)
             ├──► PostgreSQL (:5433 in Docker / :5432 local)
             ├──► RabbitMQ   (:5672 AMQP / :15672 Management UI)
             └──► Stripe API (Test Mode PaymentIntents & Webhooks)
```

### Frontend Architectural Pattern (Layered Component-Based SPA / MVVM-like)

Rather than classic imperative MVC, the React 18 frontend follows a **Layered Component-Based SPA architecture with Unidirectional Data Flow** (conceptually aligned with **MVVM — Model–View–ViewModel**), paired with **Spring Web MVC + Modular Monolith (DDD/CQRS)** on the backend.

Below is the **exact 1:1 mapping** between each architectural layer and the actual files/components in `src/`:

| Architectural Layer | Exact Components & Files in Code | Responsibility |
| :--- | :--- | :--- |
| **1. Model (DTOs, Zod Schemas & Error Contracts)** | [`auth.models.ts`](src/models/auth.models.ts), [`comanda.models.ts`](src/models/comanda.models.ts), [`factura.models.ts`](src/models/factura.models.ts), [`furnizor.models.ts`](src/models/furnizor.models.ts), [`calitate.models.ts`](src/models/calitate.models.ts), [`shipment.models.ts`](src/models/shipment.models.ts), [`document.models.ts`](src/models/document.models.ts), [`breadcrumb.models.ts`](src/models/breadcrumb.models.ts), [`problem-detail.models.ts`](src/models/problem-detail.models.ts) | Strict TypeScript domain contracts, Zod form validation schemas, and RFC 7807 `ProblemDetail` error parsing |
| **2. Data Access (API Services & HTTP Client)** | [`apiClient.ts`](src/services/apiClient.ts), [`authService.ts`](src/services/authService.ts), [`comandaService.ts`](src/services/comandaService.ts), [`comandaWorkflowService.ts`](src/services/comandaWorkflowService.ts), [`facturaService.ts`](src/services/facturaService.ts), [`facturaWorkflowService.ts`](src/services/facturaWorkflowService.ts), [`nirService.ts`](src/services/nirService.ts), [`ordinPlataService.ts`](src/services/ordinPlataService.ts), [`stripePaymentService.ts`](src/services/stripePaymentService.ts), [`furnizorService.ts`](src/services/furnizorService.ts), [`calitateService.ts`](src/services/calitateService.ts), [`fxService.ts`](src/services/fxService.ts), [`dashboardService.ts`](src/services/dashboardService.ts), [`metadataService.ts`](src/services/metadataService.ts), [`documentService.ts`](src/services/documentService.ts) | Centralized Axios client (Bearer JWT + Single-Flight Silent Refresh mutex) and 15 domain-scoped REST/RPC service clients |
| **3. ViewModel (Controllers, Hooks, Store & Contexts)** | **Controller:** [`useAuthController.ts`](src/controllers/useAuthController.ts)<br/>**Hooks:** [`useComandaWorkflowMutations.ts`](src/hooks/useComandaWorkflowMutations.ts), [`useMetadataDictionary.ts`](src/hooks/useMetadataDictionary.ts), [`useBreadcrumbs.ts`](src/hooks/useBreadcrumbs.ts), [`useTabManager.ts`](src/hooks/useTabManager.ts)<br/>**State & Policy:** [`queryClient.ts`](src/lib/queryClient.ts) (TanStack Query), [`useUiStore.ts`](src/store/useUiStore.ts) (Zustand), [`rbac.ts`](src/lib/rbac.ts)<br/>**Contexts:** [`CurrencyContext.tsx`](src/context/CurrencyContext.tsx), [`BreadcrumbContext.tsx`](src/context/BreadcrumbContext.tsx), [`TabContext.tsx`](src/context/TabContext.tsx) | Orchestrates server-state caching/invalidation, workflow mutations, live BNR/ECB FX conversion, RBAC checks, UI preferences, and multi-tab `BroadcastChannel` sync |
| **4. View — Feature Pages (16 Views)** | **Auth & Overview:** [`LoginView.tsx`](src/views/auth/LoginView.tsx), [`HomeView.tsx`](src/views/home/HomeView.tsx), [`ExecutiveDashboardView.tsx`](src/views/dashboard/ExecutiveDashboardView.tsx)<br/>**Procurement:** [`ComandaListView.tsx`](src/views/procurement/ComandaListView.tsx), [`ComandaCreateView.tsx`](src/views/procurement/ComandaCreateView.tsx), [`ComandaDetailView.tsx`](src/views/procurement/ComandaDetailView.tsx)<br/>**Finance & Treasury:** [`FacturaListView.tsx`](src/views/finance/FacturaListView.tsx), [`NirListView.tsx`](src/views/finance/NirListView.tsx), [`ThreeWayMatchWizardView.tsx`](src/views/finance/ThreeWayMatchWizardView.tsx), [`OrdinPlataListView.tsx`](src/views/finance/OrdinPlataListView.tsx)<br/>**Quality & AVL:** [`FurnizorListView.tsx`](src/views/quality/FurnizorListView.tsx), [`InspectieListView.tsx`](src/views/quality/InspectieListView.tsx), [`NcrListView.tsx`](src/views/quality/NcrListView.tsx)<br/>**System & Audit:** [`DocumentArchiveView.tsx`](src/views/system/DocumentArchiveView.tsx), [`DataRestExplorerView.tsx`](src/views/system/DataRestExplorerView.tsx), [`ErpHelpCenterView.tsx`](src/views/system/ErpHelpCenterView.tsx) | Declarative screen-level React components (`UI = f(state)`) wired to TanStack Query and React Hook Form |
| **5. View — Layout, Domain Widgets & UI Primitives** | **Layout:** [`AppShell.tsx`](src/components/layout/AppShell.tsx), [`TopBar.tsx`](src/components/layout/TopBar.tsx), [`TopMegaMenu.tsx`](src/components/layout/TopMegaMenu.tsx), [`SidebarRail.tsx`](src/components/layout/SidebarRail.tsx), [`BreadcrumbsBar.tsx`](src/components/layout/BreadcrumbsBar.tsx), [`DynamicBreadcrumbs.tsx`](src/components/layout/DynamicBreadcrumbs.tsx), [`CurrencySelectorButton.tsx`](src/components/layout/CurrencySelectorButton.tsx), [`SystemHealthBadge.tsx`](src/components/layout/SystemHealthBadge.tsx)<br/>**Domain:** [`DataTable.tsx`](src/components/domain/DataTable.tsx), [`StatusBadge.tsx`](src/components/domain/StatusBadge.tsx), [`WorkflowActionBar.tsx`](src/components/domain/WorkflowActionBar.tsx), [`ApprovalWorkflowVisualizer.tsx`](src/components/domain/ApprovalWorkflowVisualizer.tsx), [`ThreeWayMatchComparisonGrid.tsx`](src/components/domain/ThreeWayMatchComparisonGrid.tsx), [`StripeCheckoutDialog.tsx`](src/components/domain/StripeCheckoutDialog.tsx), [`TridentShipmentTimeline.tsx`](src/components/domain/TridentShipmentTimeline.tsx), [`PlanificaLotModal.tsx`](src/components/domain/PlanificaLotModal.tsx), [`DocumentAttachmentPanel.tsx`](src/components/domain/DocumentAttachmentPanel.tsx), [`KpiStrip.tsx`](src/components/domain/KpiStrip.tsx)<br/>**Brand & UI:** [`BrandLogo.tsx`](src/components/brand/BrandLogo.tsx), [`LoginSupplyChainMotion.tsx`](src/components/brand/LoginSupplyChainMotion.tsx), [`slide-over-drawer.tsx`](src/components/ui/slide-over-drawer.tsx), [`info-badge-popover.tsx`](src/components/ui/info-badge-popover.tsx), [`command.tsx`](src/components/ui/command.tsx), [`dialog.tsx`](src/components/ui/dialog.tsx), [`error-boundary.tsx`](src/components/ui/error-boundary.tsx), [`trident-toast.tsx`](src/components/ui/trident-toast.tsx) | Reusable enterprise shell, smart tables, interactive status popovers, workflow visualizers, and Radix/Tailwind primitives |
| **6. Router & Access Control (Front Controller)** | [`App.tsx`](src/App.tsx), [`AppRouter.tsx`](src/routes/AppRouter.tsx), [`ProtectedRoute.tsx`](src/routes/ProtectedRoute.tsx) | Provider composition, lazy-loaded route mapping (`React.lazy`), and RBAC route guards |

For the full end-to-end communication blueprint, Axios Single-Flight JWT refresh flow, and service catalog, see [FRONTEND_BACKEND_INTEGRATION_GUIDE.md](FRONTEND_BACKEND_INTEGRATION_GUIDE.md).

---

## 3. Prerequisites

- **Node.js 20+** (Node 22 LTS recommended) and **npm**
- **Git**
- **Docker Desktop** (recommended for automatic PostgreSQL, RabbitMQ, and Backend orchestration)
- **Java 21 JDK** (required only if running the Spring Boot backend outside Docker)
- **Stripe CLI** *(optional, only if you want live local webhook forwarding in addition to the built-in status sync fallback)*

Verify your local toolchain:

```bash
node -v
npm -v
docker --version
java -version
```

---

## 4. Cloning Both Repositories (Polyrepo Setup)

Clone both sibling repositories into the same parent directory:

```bash
mkdir trident-workspace
cd trident-workspace

# 1. Clone Backend (Spring Boot)
git clone https://github.com/SyncopeSDBIS/supply_chain_and_vendor_management_system.git

# 2. Clone Frontend (React / Vite)
git clone https://github.com/SyncopeSDBIS/trident_p2p__supply_chain_and_vendor_management_system.git

# 3. Install Frontend dependencies
cd trident_p2p__supply_chain_and_vendor_management_system
npm install
```

> **Automatic Backend Detection:** The full-stack orchestrator (`scripts/dev-fullstack.mjs`) automatically detects the sibling backend folder at `../supply_chain_and_vendor_management_system` or `../app`. If your backend lives elsewhere, set `BACKEND_REPO_DIR` in `.env.local`.

---

## 5. Environment Configuration & Stripe Test Mode

### Frontend (`.env.local` — never committed to Git)

`.env.development` ships with safe local defaults (`VITE_API_BASE_URL=/api`). To add your Stripe Test Mode publishable key or custom paths, copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `/api` | Axios base URL (`/api` uses the Vite proxy; set full origin in production) |
| `VITE_DEV_PORT` | `5173` | Local Vite dev server port |
| `VITE_API_PROXY_TARGET` | `http://localhost:8080` | Proxy target for `/api`, `/api/data-rest`, and `/actuator/health` |
| `VITE_BASE_PATH` | `/` | Public base path for static production builds |
| `BACKEND_REPO_DIR` | `../supply_chain_and_vendor_management_system` | Relative or absolute path to the sibling backend repository |
| `VITE_STRIPE_PUBLISHABLE_KEY` | *(empty)* | Stripe Test Mode publishable key (`pk_test_...`) for Checkout Elements |

### Backend Environment Variables

When running the backend locally (outside Docker Compose defaults), provide:

- `JWT_SECRET`: HMAC-SHA256 signing key (minimum 32 characters).
- `SECURITY_SEED_DEFAULT_USERS=true`: Seeds the 5 canonical demo RBAC accounts on startup.
- `STRIPE_SECRET_KEY=sk_test_...` *(optional)*: Enables live Stripe Test Mode PaymentIntent creation.
- `STRIPE_WEBHOOK_SECRET=whsec_...` *(optional)*: Verifies Stripe webhook signatures on `POST /api/v1/payments/webhook`.

*(Optional Stripe CLI forwarding during local development:)*

```bash
stripe listen --forward-to http://localhost:8080/api/v1/payments/webhook
```

---

## 6. Running the Application (Backend + Frontend)

### Option A: One-Command Full-Stack Launch (Docker + Vite) — *Recommended*

`scripts/dev-fullstack.mjs` starts PostgreSQL, RabbitMQ, and the Spring Boot backend via Docker Compose from the sibling backend repo, waits for Flyway migrations and `/actuator/health` to report `UP`, and then launches Vite at `http://localhost:5173`.

1. Make sure **Docker Desktop** is running.
2. Run from the frontend directory:

```bash
npm run dev
```

Useful companion commands:

```bash
# Start without rebuilding the Docker image (faster on subsequent runs)
node scripts/dev-fullstack.mjs --skip-build

# Inspect container status and backend healthcheck
npm run status:fullstack

# Stop all backend containers (PostgreSQL, RabbitMQ, App)
npm run stop:fullstack
```

---

### Option B: Hybrid Dev Mode (Docker DB/RabbitMQ + Local Java & Vite)

Ideal for Java IDE debugging with instant Vite HMR.

**Terminal 1 — Backend (`../supply_chain_and_vendor_management_system`):**

```powershell
cd ../supply_chain_and_vendor_management_system
$env:JWT_SECRET="supplychain-local-dev-256bit-hmac-secret-key-do-not-use-in-prod"
$env:SECURITY_SEED_DEFAULT_USERS="true"
.\scripts\run-app.ps1 -Profile 2
```

**Terminal 2 — Frontend (`./trident_p2p__supply_chain_and_vendor_management_system`):**

```bash
npm run dev:ui
```

---

### Option C: Local PostgreSQL + Local Backend & Frontend

Uses a native PostgreSQL instance on `localhost:5432` (configured in `application-postgres-local.properties`).

**Terminal 1 — Backend:**

```powershell
cd ../supply_chain_and_vendor_management_system
$env:JWT_SECRET="supplychain-local-dev-256bit-hmac-secret-key-do-not-use-in-prod"
$env:SECURITY_SEED_DEFAULT_USERS="true"
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=postgres-local,dev"
```

**Terminal 2 — Frontend:**

```bash
npm run dev:ui
```

---

### Option D: Fast In-Memory H2 Mode (No Docker / No PostgreSQL)

Best for rapid UI evaluation with zero external infrastructure.

**Terminal 1 — Backend:**

```powershell
cd ../supply_chain_and_vendor_management_system
$env:SPRING_PROFILES_ACTIVE="dev"
$env:JWT_SECRET="supplychain-local-dev-256bit-hmac-secret-key-do-not-use-in-prod"
$env:SECURITY_SEED_DEFAULT_USERS="true"
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
```

**Terminal 2 — Frontend:**

```bash
npm run dev:ui
```

---

### Running the Frontend Standalone

If the backend is already running on `http://localhost:8080`:

```bash
npm run dev:ui
```

---

## 7. Service URLs & Infrastructure Credentials

| Service | URL | Credentials / Notes |
| :--- | :--- | :--- |
| **TRIDENT ERP Web UI (Vite)** | `http://localhost:5173` | Sign in via `/login` |
| **ERP Workflow & Help Guide** | `http://localhost:5173/system/help` | Live pipeline diagrams, status dictionary & RBAC matrix |
| **Backend REST API** | `http://localhost:8080/api` | JWT Bearer auth + Silent Refresh (`/api/v1/auth/refresh`) |
| **Swagger UI (OpenAPI)** | `http://localhost:8080/swagger-ui.html` | Interactive OpenAPI 3.0 documentation |
| **Actuator Healthcheck** | `http://localhost:8080/actuator/health` | DB, RabbitMQ, Outbox, and Disk telemetry |
| **RabbitMQ Management UI** | `http://localhost:15672` | Default dev: `guest` / `guest` |
| **PostgreSQL (Docker)** | `localhost:5433` | DB: `supplychain_db` (see backend `docker-compose.yml`) |

---

## 8. Authentication, Demo Accounts & RBAC Roles

When the backend starts with `SECURITY_SEED_DEFAULT_USERS=true`, 5 canonical RBAC accounts are seeded automatically:

| Username | Password | Canonical Role | ERP Scope |
| :--- | :--- | :--- | :--- |
| `admin` | `admin123` | `ROLE_ADMIN` | Full access across all modules, PO approvals `> 50,000 RON`, HATEOAS Explorer, role impersonation |
| `achizitor` | `achizitor123` | `ROLE_PROCUREMENT` | Create/edit/approve POs (`≤ 50,000 RON`), AVL vendors, shipments & lots |
| `contabil` | `contabil123` | `ROLE_FINANCE` | Supplier invoices (AP), 3-Way Match, NIR posting, Payment Orders & Stripe treasury |
| `inspector` | `inspector123` | `ROLE_QUALITY` | AVL supplier qualification/re-evaluation, ISO 2859-1 AQL inspections & NCR-8D CAPA |
| `gestionar` | `gestionar123` | `ROLE_WAREHOUSE` | Dock goods receiving, NIR generation & lot inspection triggers |

- **Keep me signed in:** Checked stores JWT + 7-day Refresh Token in `localStorage`; unchecked stores in `sessionStorage` (cleared on tab close).
- **Silent JWT Refresh:** On `401`, `apiClient.ts` performs a single-flight mutex refresh against `POST /api/v1/auth/refresh` and transparently replays the failed request.
- **Global Multi-Tab Logout:** Signing out revokes both tokens server-side (`POST /api/v1/auth/logout`) and broadcasts `LOGOUT` across all open browser tabs via `BroadcastChannel`.

---

## 9. Key ERP Features & End-to-End Workflows

- **Control Tower Dashboard (`/dashboard`)**: Live PostgreSQL KPIs, ECB/BNR multi-currency FX normalization (`RON`/`EUR`/`USD`), grouped trend chart, actionable deep-linked Action Queue, and System Health telemetry.
- **Navigation & Productivity**: Switchable **Sidebar Rail** and **Enterprise Mega-Menu**, declarative **Breadcrumbs Bar** with entity siblings, pinned Quick Access bookmarks, **`Ctrl+K` Command Palette**, and adaptive **Dark / Light Mode**.
- **Smart Data Tables (`DataTable`)**: Dynamic per-column sorting & faceted filtering (zero hardcoding), automatic **Scoped View** column collapsing when filtering by a single exact status, and click-to-inspect detail drawers.
- **Backend-Driven Status Semantics & Help Center (`/system/help`)**: Every status badge features an interactive `(i)` popover fed from `GET /api/v1/metadata/dictionary` (business meaning, next action, immutability, allowed transitions), plus live interactive pipeline diagrams backed by PostgreSQL state counts (`GET /api/v1/metadata/workflows`).
- **Complete P2P Lifecycle**:
  1. **AVL Suppliers (`/quality/suppliers`)** — register, edit master data, approve, block, or trigger audited re-evaluation.
  2. **Purchase Orders (`/procurement/orders`)** — draft editing, threshold approval, Return to Draft, vendor confirmation, lot planning, AWB shipping, partial/full receipt, Close Short, and Cancel.
  3. **AQL Inspections & NCR-8D (`/quality/inspections`, `/quality/ncr`)** — ISO 2859-1 sampling verdicts, auto-opened NCR-8D, root cause (D4), CAPA (D5), verification (D7), re-open, escalate, cancel, and closure (D8).
  4. **NIR, Invoices & 3-Way Match (`/finance/nir`, `/finance/invoices`, `/finance/reconciliation-3way`)** — ±2% ex-VAT tolerance check, multi-NIR aggregation, dispute resolution, audited variance override, GL posting, and reversal.
  5. **Treasury & Stripe (`/finance/payment-orders`)** — Four-Eyes approval, Stripe Payment Element checkout, webhook + direct status sync, bank rejection retry, and cancellation.
  6. **DMS & Spring Data REST Explorer (`/system/documents`, `/system/data-rest`)** — file attachments, HAL/JSON hypermedia navigator, `/search` query builder, Copy as `cURL`, 1-click `Prepare PATCH`, and live Audit Diff.

---

## 10. NPM Scripts, Build & Testing

Run from the frontend repository root:

| Script | Command | Purpose |
| :--- | :--- | :--- |
| `npm run dev` | `node scripts/dev-fullstack.mjs` | Orchestrate Docker backend + PostgreSQL + RabbitMQ + Vite UI |
| `npm run dev:ui` | `vite` | Start Vite dev server only (`:5173`) |
| `npm run stop:fullstack` | `node scripts/dev-fullstack.mjs --stop` | Stop backend Docker containers |
| `npm run status:fullstack` | `node scripts/dev-fullstack.mjs --status` | Check container status and `/actuator/health` |
| `npm run typecheck` | `tsc -b --noEmit` | Strict TypeScript type checking |
| `npm run lint` | `eslint .` | Static ESLint analysis |
| `npm run format:check` | `prettier --check ...` | Verify Prettier formatting |
| `npm run build` | `tsc -b && vite build` | Production build to `dist/` |
| `npm run preview` | `vite preview` | Preview production bundle locally |
| `npm test` | `vitest run` | Run Vitest unit tests (`src/__tests__/`) |
| `npm run test:e2e` | `tsx e2e/src/test-runner.ts` | Run Selenium E2E suite (requires running backend + UI) |

---

## 11. Frontend Project Structure

```text
trident_p2p__supply_chain_and_vendor_management_system/
├── index.html                        # HTML5 shell, Inter + JetBrains Mono fonts, PWA manifest
├── public/                           # Adaptive light/dark favicon.svg & manifest.json
├── scripts/dev-fullstack.mjs         # Polyrepo full-stack orchestrator (Docker Compose + Vite)
├── e2e/src/                          # Selenium WebDriver E2E tests (Auth + P2P)
├── vite.config.ts                    # Dev proxy (/api, /api/data-rest, /actuator/health -> :8080)
└── src/
    ├── App.tsx                       # QueryClientProvider, TabProvider, BreadcrumbProvider, ErrorBoundary
    ├── index.css                     # Light/Dark design tokens & motion keyframes
    ├── components/
    │   ├── brand/                    # BrandLogo & adaptive 5-act LoginSupplyChainMotion
    │   ├── layout/                   # AppShell, SidebarRail, TopBar, TopMegaMenu, BreadcrumbsBar
    │   ├── domain/                   # DataTable, StatusBadge, WorkflowActionBar, StripeCheckoutDialog, 3-Way Match
    │   └── ui/                       # Radix/Tailwind primitives (Button, Input, Dialog, SlideOverDrawer, InfoBadgePopover)
    ├── context/                      # TabContext (dynamic favicon/title, BroadcastChannel) & BreadcrumbContext
    ├── hooks/                        # useBreadcrumbs, useTabManager, useMetadataDictionary, useComandaWorkflowMutations
    ├── lib/                          # rbac.ts, queryClient.ts, utils.ts (ID shortening, currency formatting)
    ├── models/                       # TypeScript DTOs & Zod validation schemas
    ├── routes/                       # AppRouter (declarative RouteMeta + lazy views) & ProtectedRoute
    ├── services/                     # apiClient (Silent JWT Refresh) & domain API services
    ├── store/                        # Zustand UI store (theme, sidebar/mega-menu, density, toasts)
    └── views/                        # Feature pages (auth, home, dashboard, procurement, finance, quality, system)
```

---

## 12. Troubleshooting

1. **`[Full-Stack] Backend repository not found (missing docker-compose.yml)`**
   - Ensure you cloned [supply_chain_and_vendor_management_system](https://github.com/SyncopeSDBIS/supply_chain_and_vendor_management_system) as a sibling folder, or set `BACKEND_REPO_DIR` in `.env.local`.

2. **`[Full-Stack] Docker daemon is not running`**
   - Start **Docker Desktop** and wait until the engine is ready, then re-run `npm run dev` (or use [Option D — In-Memory H2](#option-d-fast-in-memory-h2-mode-no-docker--no-postgresql)).

3. **`401 Invalid credentials` on demo accounts**
   - Verify the backend was started with `SECURITY_SEED_DEFAULT_USERS=true` so default accounts are seeded into PostgreSQL/H2.

4. **Stripe Checkout shows `Stripe Checkout Unavailable`**
   - Create `.env.local` in the frontend root with `VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...` and restart Vite (`npm run dev:ui`).

5. **Port `8080` or `5173` already in use**
   - Stop existing backend containers with `npm run stop:fullstack`, or check listening processes on Windows:
     ```powershell
     Get-NetTCPConnection -LocalPort 8080,5173 -State Listen -ErrorAction SilentlyContinue | Select-Object LocalPort, OwningProcess
     ```
