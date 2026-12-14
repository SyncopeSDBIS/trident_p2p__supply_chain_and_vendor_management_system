# TRIDENT — Supply Chain Enterprise ERP (Frontend UI)

Interfață web enterprise **Procure-to-Pay (P2P)** construită cu **React 18**, **TypeScript**, **Vite**, **Tailwind CSS**, **Radix UI**, **TanStack Query / Table**, **React Hook Form + Zod** și **Zustand**, proiectată pentru operare ERP de mare densitate și integrată 1:1 cu backend-ul modular **Spring Boot 3.3.5** din repository-ul frate (`../app`).

---

## Cuprins

1. [Arhitectură & Comunicare Backend–Frontend](#1-arhitectură--comunicare-backendfrontend)
2. [Cerințe Preliminare](#2-cerințe-preliminare)
3. [Configurare & Variabile de Mediu](#3-configurare--variabile-de-mediu)
4. [Pornirea Aplicației (Backend + Frontend)](#4-pornirea-aplicației-backend--frontend)
   - [Metoda A: Pornire completă cu 1 comandă (Docker Full-Stack + Vite)](#metoda-a-pornire-completă-cu-1-comandă-docker-full-stack--vite-recomandată)
   - [Metoda B: Mod Hibrid Dev (PostgreSQL & RabbitMQ în Docker + Backend & Frontend local)](#metoda-b-mod-hibrid-dev-postgresql--rabbitmq-în-docker--backend--frontend-local)
   - [Metoda C: PostgreSQL 17 Local Windows (port 5432) + Backend & Frontend local](#metoda-c-postgresql-17-local-windows-port-5432--backend--frontend-local)
   - [Metoda D: Mod Rapid In-Memory H2 (fără Docker și fără PostgreSQL)](#metoda-d-mod-rapid-in-memory-h2-fără-docker-și-fără-postgresql)
   - [Pornirea separată doar a Frontend-ului](#pornirea-separată-doar-a-frontend-ului)
5. [URL-uri de Acces & Credențiale Infrastructură](#5-url-uri-de-acces--credențiale-infrastructură)
6. [Autentificare, Conturi Demo & Roluri RBAC](#6-autentificare-conturi-demo--roluri-rbac)
7. [Ghid de Utilizare a Aplicației (Fluxuri & Module ERP)](#7-ghid-de-utilizare-a-aplicației-fluxuri--module-erp)
8. [Scripturi NPM, Build & Testare (Unit + E2E)](#8-scripturi-npm-build--testare-unit--e2e)
9. [Structura Proiectului Frontend](#9-structura-proiectului-frontend)
10. [Depanare Rapidă (Troubleshooting)](#10-depanare-rapidă-troubleshooting)

---

## 1. Arhitectură & Comunicare Backend–Frontend

Proiectul funcționează într-o configurație **polyrepo** cu două foldere frate:

- **Backend (`../app`)**: Spring Boot 3.3.5 (Java 21), PostgreSQL 16/17 + Flyway (`V1..V21`), RabbitMQ 3.13 (AMQP + Transactional Outbox), Stripe simulation/webhooks, securitate JWT + RBAC. Ascultă pe **`http://localhost:8080`**.
- **Frontend (`./ui`)**: SPA React + Vite. Ascultă pe **`http://localhost:5173`** și redirecționează automat prin proxy (`/api` și `/comenzi-data` în `vite.config.ts`) către `http://localhost:8080`.

```text
Browser (http://localhost:5173)
   │
   ├──► Vite Dev Server (:5173) ──► React 18 SPA (JWT Bearer în localStorage)
   │        │
   │        └── Proxy /api/* & /comenzi-data/*
   │                 ▼
   └──► Spring Boot Backend (:8080)
             ├──► PostgreSQL (:5433 în Docker / :5432 local)
             └──► RabbitMQ   (:5672 AMQP / :15672 Management UI)
```

---

## 2. Cerințe Preliminare

- **Node.js 20+** (recomandat Node 22 LTS) și **npm**
- **Java 21 JDK** (necesar doar dacă rulezi backend-ul local fără Docker)
- **Docker Desktop** (recomandat pentru orchestrarea automată a PostgreSQL, RabbitMQ și backend-ului)

Verificare rapidă în PowerShell:

```powershell
node -v
npm -v
java -version
docker --version
```

---

## 3. Configurare & Variabile de Mediu

### Frontend (`./ui`)

Fișierul `.env.development` este preconfigurat pentru dezvoltare locală:

```env
VITE_API_BASE_URL=/api
VITE_APP_NAME=SupplyChain Enterprise ERP
VITE_APP_ENV=development
```

Pentru suprascrieri locale (fără a modifica fișierele versionate), copiază `.env.example` în `.env.local`:

| Variabilă | Implicit | Rol |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `/api` | Prefixul cererilor Axios (`/api` pentru proxy Vite sau URL complet în producție) |
| `VITE_DEV_PORT` | `5173` | Portul serverului Vite |
| `VITE_API_PROXY_TARGET` | `http://localhost:8080` | Ținta proxy pentru `/api`, `/comenzi-data` și `/actuator/health` |
| `VITE_BASE_PATH` | `/` | Base path pentru build-ul static |
| `BACKEND_REPO_DIR` | `../app` | Calea către repo-ul de backend folosit de `npm run dev` |

### Backend (`../app`)

Când pornești backend-ul local (fără `docker-compose.yml`), asigură următoarele variabile esențiale:

- `JWT_SECRET`: cheie HMAC-SHA256 de minim 32 caractere (ex. `supplychain-local-dev-256bit-hmac-secret-key-do-not-use-in-prod`).
- `SECURITY_SEED_DEFAULT_USERS=true`: activează crearea automată a conturilor demo la pornire (`admin`, `achizitor`, `inspector`, `contabil`, `gestionar`).

---

## 4. Pornirea Aplicației (Backend + Frontend)

Instalarea inițială a dependențelor frontend (o singură dată):

```powershell
cd ./ui
npm install
```

### Metoda A: Pornire completă cu 1 comandă (Docker Full-Stack + Vite) *(Recomandată)*

Scriptul `scripts/dev-fullstack.mjs` pornește automat PostgreSQL, RabbitMQ și containerul Spring Boot din `../app`, așteaptă ca `/actuator/health` să devină `UP` (inclusiv migrările Flyway și seed-ul de utilizatori), apoi pornește Vite pe `http://localhost:5173`.

1. Asigură-te că **Docker Desktop** este pornit.
2. Rulează din `./ui`:

```powershell
cd ./ui
npm run dev
```

Comenzi utile asociate:

```powershell
# Pornire fără rebuild de imagine Docker (mai rapid după prima rulare)
node scripts/dev-fullstack.mjs --skip-build

# Verificare stare containere Docker + healthcheck backend
npm run status:fullstack

# Oprire completă containere backend (PostgreSQL, RabbitMQ, App)
npm run stop:fullstack
```

---

### Metoda B: Mod Hibrid Dev (PostgreSQL & RabbitMQ în Docker + Backend & Frontend local)

Recomandată pentru debugging Java în IDE + HMR instant în frontend.

**Terminal 1 — Backend (`../app`):**

```powershell
cd ../app
$env:JWT_SECRET="supplychain-local-dev-256bit-hmac-secret-key-do-not-use-in-prod"
$env:SECURITY_SEED_DEFAULT_USERS="true"
.\scripts\run-app.ps1 -Profile 2
```

*(Scriptul pornește containerele `postgres` pe port `5433` și `rabbitmq` pe `5672`/`15672`, apoi lansează `.\mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=postgres-docker`.)*

**Terminal 2 — Frontend (`./ui`):**

```powershell
cd ./ui
npm run dev:ui
```

---

### Metoda C: PostgreSQL 17 Local Windows (port 5432) + Backend & Frontend local

Folosește o instanță PostgreSQL instalată nativ pe Windows (`localhost:5432`, DB `supplychain_db`, user `postgres`, parolă `1234` conform `application-postgres-local.properties`).

1. *(Opțional, prima dată)* Creează baza de date locală:

```powershell
cd ../app
.\scripts\db-manager.ps1 -Action local-create-db
```

2. **Terminal 1 — Backend (`../app`):**

```powershell
cd ../app
$env:JWT_SECRET="supplychain-local-dev-256bit-hmac-secret-key-do-not-use-in-prod"
$env:SECURITY_SEED_DEFAULT_USERS="true"
# Opțional: dacă nu ai RabbitMQ local pornit, dezactivează listener-ul AMQP sau pornește doar rabbitmq în Docker
# docker compose up -d rabbitmq
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=postgres-local,dev"
```

3. **Terminal 2 — Frontend (`./ui`):**

```powershell
cd ./ui
npm run dev:ui
```

---

### Metoda D: Mod Rapid In-Memory H2 (fără Docker și fără PostgreSQL)

Ideal pentru testare rapidă a interfeței fără baze de date externe (datele se păstrează în memorie pe durata rulării).

**Terminal 1 — Backend (`../app`):**

```powershell
cd ../app
$env:SPRING_PROFILES_ACTIVE="dev"
$env:JWT_SECRET="supplychain-local-dev-256bit-hmac-secret-key-do-not-use-in-prod"
$env:SECURITY_SEED_DEFAULT_USERS="true"
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
```

**Terminal 2 — Frontend (`./ui`):**

```powershell
cd ./ui
npm run dev:ui
```

---

### Pornirea separată doar a Frontend-ului

Dacă backend-ul rulează deja pe `http://localhost:8080`:

```powershell
cd ./ui
npm run dev:ui
```

Pentru a opri containerele backend ulterior (din `../app`):

```powershell
.\scripts\stop-app.ps1          # Oprește containerele, păstrează volumele DB
.\scripts\stop-app.ps1 -All     # Oprește și șterge volumele (reset complet DB)
```

---

## 5. URL-uri de Acces & Credențiale Infrastructură

| Serviciu | URL | Credențiale / Note |
| :--- | :--- | :--- |
| **Aplicația Web ERP (Vite UI)** | `http://localhost:5173` | Autentificare prin `/login` |
| **Backend REST API** | `http://localhost:8080/api` | JWT Bearer (CORS activat pentru `localhost:*`) |
| **Swagger UI (OpenAPI)** | `http://localhost:8080/swagger-ui.html` | Documentație interactivă endpoint-uri |
| **OpenAPI JSON** | `http://localhost:8080/api-docs` | Specificație OpenAPI 3.0 |
| **Actuator Healthcheck** | `http://localhost:8080/actuator/health` | Status DB, RabbitMQ, Outbox, Disk |
| **RabbitMQ Management UI** | `http://localhost:15672` | User: `guest` / Parolă: `guest` |
| **PostgreSQL (Docker)** | `localhost:5433` | DB: `supplychain_db` · User: `supplychain` · Pass: `supplychain_secret_change_in_prod` |
| **PostgreSQL (Local Windows)** | `localhost:5432` | DB: `supplychain_db` · User: `postgres` · Pass: `1234` |

---

## 6. Autentificare, Conturi Demo & Roluri RBAC

Când backend-ul pornește cu `SECURITY_SEED_DEFAULT_USERS=true` (activ implicit în profilul `dev` și în `npm run dev`), sunt create automat următoarele conturi (definite în `AutentificareCtrl.java`):

| Username | Parolă | Rol RBAC Canonic | Responsabilitate ERP |
| :--- | :--- | :--- | :--- |
| `admin` | `admin123` | `ROLE_ADMIN` | Acces complet în toate modulele + HATEOAS Explorer + aprobare PO `> 50.000 RON` + impersonare |
| `achizitor` | `achizitor123` | `ROLE_PROCUREMENT` | Creare/aprobare comenzi PO (`≤ 50.000 RON`), consultare furnizori AVL, livrări & loturi |
| `contabil` | `contabil123` | `ROLE_FINANCE` | Facturi AP, reconciliere 3-Way Match, ordine de plată și trezorerie |
| `inspector` | `inspector123` | `ROLE_QUALITY` | Calificare furnizori AVL, inspecții AQL (ISO 2859-1) și rapoarte NCR-8D |
| `gestionar` | `gestionar123` | `ROLE_WAREHOUSE` | Recepții marfă la rampă, note NIR și inițiere inspecții loturi |

### Schimbare de rol în timp real (doar `ROLE_ADMIN`)
- După autentificare cu un cont **`ROLE_ADMIN`**, în bara de sus (**TopBar**), selectorul **Impersonate Role Context** apelează `POST /api/auth/impersonate` și emite un JWT valid pentru oricare din cele 5 roluri canonice (`ROLE_ADMIN`, `ROLE_PROCUREMENT`, `ROLE_FINANCE`, `ROLE_QUALITY`, `ROLE_WAREHOUSE`). Pentru rolurile non-admin, selectorul de impersonare nu este randat în DOM.
  - `ROLE_CFO`: trezorerie și control financiar

---

## 7. Ghid de Utilizare a Aplicației (Fluxuri & Module ERP)

### Navigare & Instrumente Workspace
- **Sidebar Rail colapsabil** (`220px` extins / `48px` colapsat): grupat pe `Workspace`, `Procurement`, `Finance & AP`, `Quality & AVL` și `System`, filtrat automat în funcție de rolul activ și cu contoare live pentru aprobări și excepții.
- **TopBar (`44px`)**: include breadcrumb-uri ierarhice interactive, declanșator Command Palette (**`Ctrl+K`** / **`⌘K`**), selector **Active Legal Entity**, selector **Fiscal Period**, comutator densitate tabel (**`Grid: Dense / Std`**), comutator temă (**`Light / Dark`**) și **Active RBAC Context**.
- **Command Center (`/`) & Executive Dashboard (`/dashboard`)**: KPI strip pe un rând cu cifre aliniate tabular și cozi operaționale directe pentru aprobări PO, facturi de reconciliat și alerte NCR-8D.

### Fluxul complet End-to-End Procure-to-Pay (P2P)

1. **Calificare Furnizori (`/quality/suppliers` — Approved Vendor List)**
   - Click pe **Register Vendor** pentru a înregistra un furnizor candidat (intră în starea `InEvaluare`).
   - Click pe **Approve AVL** pentru a-l califica (`Aprobat`), permițând plasarea de comenzi către el.
   - Click pe orice rând din tabel pentru a deschide inspectorul lateral (Slide-Over Drawer).

2. **Emitere Comandă de Achiziție (`/procurement/orders/new`)**
   - Completează antetul comenzii (`Purchase Order #`, `Vendor (AVL)`, `Requested Delivery Date`, `Receiving Warehouse`) și liniile de articole (`SKU`, `Quantity`, `UoM`, `Unit Price`, `CCY`).
   - Poți naviga rapid prin celulele tabelului cu **`Tab`** / **`Enter`** (`Enter` pe ultima celulă adaugă automat o linie nouă).
   - La **Submit Purchase Order**, comanda este creată în starea `Solicitat` cu pragul RBAC calculat automat.

3. **Aprobare, Loturi, Expediere & Recepție (`/procurement/orders/:id`)**
   - **Workflow Bar**:
     - `Solicitat` → **Aproba Comanda (RBAC)** (sau **Reject**).
     - `Aprobat` → **Confirm Vendor Commitment** (data promisă de livrare).
     - **Plan Lot**: planifică loturi fizice (`LOT-YYYY-XXXX`) în modalul dedicat.
     - `Confirmat` → **Register Shipment (AWB)** (transportator + AWB, vizibile în tab-ul *Shipments & AWB*).
     - `Confirmat` / `Expediat` → **Record Goods Receipt** (recepția cantitativă pe rampă declanșează generarea automată a **NIR**-ului în modulul financiar).
     - `Receptionat` → **Close Order** pentru închiderea definitivă a dosarului.

4. **Controlul Calității AQL & NCR-8D (`/quality/inspections`, `/quality/ncr`)**
   - În **AQL Quality Inspections Queue**, selectează **Record Verdict** și introdu numărul de defecte găsite în eșantionul ISO 2859-1 (`n`, `Ac`, `Re`).
   - Dacă defectele depășesc pragul `Ac`, sistemul respinge lotul și deschide automat un tichet **NCR-8D** în `/quality/ncr`, care poate fi închis după verificarea CAPA (`Close NCR`).

5. **Recepție NIR, Facturare & 3-Way Match (`/finance/nir`, `/finance/invoices`, `/finance/reconciliation-3way`)**
   - Consultă notele de intrare-recepție în **Goods Receipt Notes Register** (`/finance/nir`).
   - Înregistrează factura furnizor în **Invoices Payable Register** (`/finance/invoices`) prin **Register Invoice**.
   - Deschide **3-Way Matching Reconciliation Wizard** (`/finance/reconciliation-3way`), selectează factura și verifică matricea SKU (`PO ↔ NIR ↔ Factură`, toleranță `±2.0%`):
     - Click **Execute 3-Way Match** (`Inregistrata` → `Reconciliata` sau `BlocataDiscrepante`).
     - Click **Authorize Payment Order** pentru a genera și aproba ordinul de plată.

6. **Trezorerie & Ordine de Plată (`/finance/payment-orders`)**
   - Pentru ordinele în starea `Aprobat`, click **Transmit to Bank**, validează IBAN-ul beneficiarului și confirmă transmiterea.

7. **Documente DMS & Explorator HAL (`/system/documents`, `/system/data-rest`)**
   - **Document Archive (DMS)** permite atașarea și descărcarea fișierelor (`PDF`, `PNG`, `JPG`, `DOCX`, `XML`, max `15 MB`) pe comenzi, facturi și NCR-uri.
   - **REST HAL Explorer** (accesibil pentru `ROLE_ADMIN`) permite inspectarea interactivă a resurselor Spring Data REST HATEOAS (`/comenzi-data`).

---

## 8. Scripturi NPM, Build & Testare (Unit + E2E)

Toate comenzile de mai jos se rulează din `./ui`:

| Script | Comandă | Scop |
| :--- | :--- | :--- |
| `npm run dev` | `node scripts/dev-fullstack.mjs` | Pornește backend Docker + PostgreSQL + RabbitMQ + Vite UI |
| `npm run dev:ui` | `vite` | Pornește doar serverul de dezvoltare Vite (`:5173`) |
| `npm run stop:fullstack` | `node scripts/dev-fullstack.mjs --stop` | Oprește containerele Docker din backend |
| `npm run status:fullstack` | `node scripts/dev-fullstack.mjs --status` | Verifică statusul containerelor și `/actuator/health` |
| `npm run typecheck` | `tsc -b --noEmit` | Verificare strictă TypeScript |
| `npm run lint` | `eslint .` | Analiză statică ESLint |
| `npm run format:check` | `prettier --check ...` | Verificare formatare cod Prettier |
| `npm run build` | `tsc -b && vite build` | Build de producție în `dist/` |
| `npm run preview` | `vite preview` | Previzualizare locală a build-ului `dist/` |
| `npm test` | `vitest run` | Rulează testele unitare Vitest (`src/__tests__/`) |
| `npm run test:e2e` | `tsx e2e/src/test-runner.ts` | Rulează suita Selenium E2E (necesită backend + UI pornite) |

---

## 9. Structura Proiectului Frontend

```text
ui/
├── index.html                        # Shell HTML5, fonturi Inter + JetBrains Mono, favicon.svg
├── public/favicon.svg                # Emblemă vectorială TRIDENT adaptivă light/dark
├── tailwind.config.js                # Configurație Tailwind (darkMode: class, radii 4px/2px, brand #002B5B)
├── vite.config.ts                    # Proxy /api & /comenzi-data -> http://localhost:8080
├── scripts/dev-fullstack.mjs         # Orchestrator full-stack (Docker Compose + Vite)
├── e2e/src/                          # Teste automate Selenium WebDriver (Auth + P2P)
└── src/
    ├── App.tsx                       # QueryClientProvider, ErrorBoundary, sincronizare temă
    ├── index.css                     # Design tokens CSS light/dark & tabular-nums
    ├── components/
    │   ├── brand/BrandLogo.tsx       # Componenta unică de brand TRIDENT
    │   ├── layout/                   # AppShell, SidebarRail, TopBar, DynamicBreadcrumbs
    │   ├── domain/                   # DataTable, KpiStrip, StatusBadge, 3-Way Match, WorkflowBar
    │   └── ui/                       # Primitive Radix/Tailwind (Button, Input, Table, Dialog, Drawer)
    ├── controllers/                  # Hook-uri de orchestrare (useAuthController, etc.)
    ├── hooks/                        # useBreadcrumbs, useComandaWorkflowMutations
    ├── models/                       # Tipuri DTO și scheme Zod
    ├── routes/                       # AppRouter (lazy routes) + ProtectedRoute (RBAC)
    ├── services/                     # Client Axios + servicii API per modul
    ├── store/                        # Store Zustand (useUiStore: temă, sidebar, densitate, entitate)
    └── views/                        # Paginile aplicației (auth, home, dashboard, procurement, finance, quality, system)
```

---

## 10. Depanare Rapidă (Troubleshooting)

1. **`[Full-Stack] Docker daemon nu ruleaza`**
   - Pornește **Docker Desktop** și așteaptă ca motorul Docker să fie gata, apoi rulează din nou `npm run dev`. Alternativ, folosește [Metoda C](#metoda-c-postgresql-17-local-windows-port-5432--backend--frontend-local) sau [Metoda D (H2)](#metoda-d-mod-rapid-in-memory-h2-fără-docker-și-fără-postgresql).

2. **`/actuator/health` returnează `503` cu `rabbit: DOWN`**
   - Backend-ul rulează cu profilul PostgreSQL, dar RabbitMQ nu este pornit pe portul `5672`. Pornește RabbitMQ (`docker compose up -d rabbitmq` din `../app`) sau folosește profilul `dev` cu `RABBITMQ_ENABLED=false`.

3. **Eroare la autentificare (`401` / credențiale invalide pe conturile demo)**
   - Asigură-te că backend-ul a fost pornit cu `SECURITY_SEED_DEFAULT_USERS=true` (necesar la prima pornire a bazei de date pentru inserarea conturilor `admin`, `achizitor`, `inspector`, `contabil`, `gestionar`).

4. **Portul `8080` sau `5173` este deja ocupat**
   - Verifică procesele active în PowerShell și oprește-le înainte de repornire:
     ```powershell
     Get-NetTCPConnection -LocalPort 8080,5173 -State Listen -ErrorAction SilentlyContinue | Select-Object LocalPort, OwningProcess
     ```
   - Pentru oprirea containerelor Docker: `npm run stop:fullstack` (din `ui`) sau `.\scripts\stop-app.ps1` (din `app`).

5. **Eroare Flyway (`Migration checksum mismatch`) la pornirea Docker**
   - Curăță volumul vechi al bazei de date și reconstruiește din `../app`:
     ```powershell
     .\scripts\stop-app.ps1 -All
     ```
     Apoi rulează din nou `npm run dev` din `./ui`.
