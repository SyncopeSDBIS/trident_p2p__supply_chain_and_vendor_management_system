# TRIDENT Supply Chain ERP — Ghid de Integrare Frontend ↔ Backend & Arhitectură API Client

Acest document explică **exact cum comunică frontend-ul React 18 / TypeScript / Vite** ([trident_p2p__supply_chain_and_vendor_management_system](https://github.com/SyncopeSDBIS/trident_p2p__supply_chain_and_vendor_management_system)) cu **backend-ul Spring Boot 3.3.5 / Java 21** ([supply_chain_and_vendor_management_system](https://github.com/SyncopeSDBIS/supply_chain_and_vendor_management_system)), incluzând blueprint-ul de comunicație, autentificarea JWT + Silent Refresh, proxy-ul de rețea, catalogul serviciilor API și mecanismele de reziliență.

> **Document complementar (Backend):** Pentru detaliile despre controllerele Spring Boot, adnotări REST, CRUD vs. Non-CRUD, Spring Data REST HATEOAS și cerințe nonfuncționale (NFR), consultă [REST_API_NFR_HATEOAS_GUIDE.md](https://github.com/SyncopeSDBIS/supply_chain_and_vendor_management_system/blob/main/REST_API_NFR_HATEOAS_GUIDE.md).

### Cuprins Rapid
- [1. Blueprint Arhitectural de Integrare (End-to-End)](#1-blueprint-arhitectural-de-integrare-end-to-end)
- [2. Proxy Vite, Variabile de Mediu & Politica CORS](#2-proxy-vite-variabile-de-mediu--politica-cors)
- [3. Stratul HTTP Centralizat (`apiClient.ts`) & Silent JWT Refresh](#3-stratul-http-centralizat-apiclientts--silent-jwt-refresh)
  - [3.1 Diagrama de Secvență: Login, 401 Single-Flight Refresh & Multi-Tab Logout](#31-diagrama-de-secvență-login-401-single-flight-refresh--multi-tab-logout)
  - [3.2 „Keep me signed in” & Protecția Anti-XSS (`HttpOnly` Cookie)](#32-keep-me-signed-in--protecția-anti-xss-httponly-cookie)
  - [3.3 Implementarea Reală din `apiClient.ts`](#33-implementarea-reală-din-apiclientts)
- [4. Catalogul Celor 15 Servicii API (`src/services/`)](#4-catalogul-celor-15-servicii-api-srcservices)
- [5. Separarea Stării: TanStack Query vs. Zustand vs. Contexte React](#5-separarea-stării-tanstack-query-vs-zustand-vs-contexte-react)
- [6. Contractul de Erori RFC 7807 (`ProblemDetail`) & Validarea Dublă](#6-contractul-de-erori-rfc-7807-problemdetail--validarea-dublă)
- [7. Integrări Enterprise Speciale (HATEOAS, Stripe, FX Live, Metadata, Health)](#7-integrări-enterprise-speciale-hateoas-stripe-fx-live-metadata-health)
- [8. Optimizare Build (`manualChunks`) & Checklist de Producție](#8-optimizare-build-manualchunks--checklist-de-producție)

---

## 1. Blueprint Arhitectural de Integrare (End-to-End)

Aplicația folosește o arhitectură **Polyrepo Decuplată** (SPA static React + REST API stateless Spring Boot). Frontend-ul **nu conține logică de business duplicată sau date mock**: fiecare cifră, curs valutar, regulă de tranziție și stare de sănătate provine live din backend.

```mermaid
flowchart TD
    subgraph Browser["Browser Client (React 18 + TypeScript + Vite 6)"]
        Views["Views & UI Components<br/>(DataTable, TopMegaMenu, 3-Way Match, Explorer)"]
        RHF["React Hook Form + Zod<br/>(Validare Client-Side)"]
        State["State Layer<br/>TanStack Query (Server Cache) · Zustand (UI)<br/>CurrencyContext (FX) · TabContext (BroadcastChannel)"]
        Services["15 Domain API Services (src/services/*)<br/>(comandaService, facturaService, fxService, ...)"]
        Axios["apiClient.ts (Axios Singleton)<br/>• Request Interceptor: Bearer JWT<br/>• Response Interceptor: 401 Single-Flight Refresh<br/>• Error Normalizer: RFC 7807 ProblemDetail"]

        Views --> RHF & State
        State --> Services
        Services --> Axios
    end

    subgraph Edge["Network Edge"]
        Proxy["Dev: Vite Proxy (:5173 → :8080)<br/>Prod: Nginx / Reverse Proxy (HTTPS + CORS)"]
    end

    subgraph Backend["Spring Boot 3.3.5 Backend (:8080)"]
        Filters["Security & Telemetry Pipeline<br/>RequestCorrelationFilter (X-Request-Id)<br/>→ RateLimitingFilter (300/min | 15/min)<br/>→ RbacSecurityFilter (JWT HS256 + RBAC)"]
        API["REST Endpoints<br/>• /api/v1/** (Canonical CRUD & Actions)<br/>• /api/workflows/** (RPC Orchestration)<br/>• /api/data-rest/** (HAL+JSON Level 3)<br/>• /actuator/health (Live Telemetry)"]
        Core["Domain Services + PostgreSQL 16 + RabbitMQ<br/>+ Stripe API + BNR XML / ECB FX"]

        Filters --> API --> Core
    end

    Axios -->|"HTTP/JSON · Bearer JWT<br/>Cookie: trident_refresh_token (HttpOnly)"| Proxy
    Proxy --> Filters
```

---

## 2. Proxy [Vite](https://vite.dev/config/server-options.html#server-proxy), Variabile de Mediu & Politica [CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS)

### 2.1 Cum funcționează proxy-ul în Development ([vite.config.ts](vite.config.ts))
În mediul local, browser-ul rulează pe `http://localhost:5173`, iar Spring Boot pe `http://localhost:8080`. Pentru a evita erorile CORS și pentru ca browser-ul să trimită automat cookie-ul `HttpOnly; SameSite=Strict` pe aceeași origine, `vite.config.ts` redirecționează transparent rutele de backend:

```ts
server: {
  port: devPort, // default 5173
  strictPort: true,
  proxy: {
    '/api':          { target: apiProxyTarget, changeOrigin: true, secure: false },
    '/comenzi-data': { target: apiProxyTarget, changeOrigin: true, secure: false },
    '/actuator':     { target: apiProxyTarget, changeOrigin: true, secure: false },
  },
}
```

Astfel, orice apel din frontend către `/api/v1/comenzi`, `/api/data-rest` sau `/actuator/health` pare *same-origin* pentru browser, dar este rutat server-side către `http://localhost:8080`.

### 2.2 Variabile de Mediu (`.env.development` / `.env.local`)

| Variabilă | Valoare implicită | Rol |
|---|---|---|
| `VITE_API_BASE_URL` | `/api` | Prefixul de bază pentru [apiClient.ts](src/services/apiClient.ts). În dev folosește proxy-ul Vite (`/api`); în producție poate indica direct originea API (ex. `https://api.trident-erp.ro/api`). |
| `VITE_API_PROXY_TARGET` | `http://localhost:8080` | Ținta proxy-ului Vite în dezvoltare locală. |
| `VITE_DEV_PORT` | `5173` | Portul fix (`strictPort: true`) al serverului Vite. |
| `VITE_BASE_PATH` | `/` | Calea publică de bază pentru build-urile statice (ex. GitHub Pages). |
| `VITE_STRIPE_PUBLISHABLE_KEY` | *(gol)* | Cheia publică Stripe (`pk_test_...`) pentru [Stripe Elements](https://docs.stripe.com/payments/elements) (niciodată cheia secretă `sk_test_...`!). |
| `BACKEND_REPO_DIR` | `../supply_chain_and_vendor_management_system` | Folosit de orchestratorul [scripts/dev-fullstack.mjs](scripts/dev-fullstack.mjs) pentru pornirea automată a containerelor Docker din repo-ul de backend. |

> **CORS în Producție:** Backend-ul permite originile configurate în `cors.allowed-origin-patterns`, are `allowCredentials=true` (necesar pentru cookie-ul `trident_refresh_token`) și expune explicit antetele `ETag`, `X-Request-Id`, `RateLimit-*`, `Allow`, `Content-Disposition`, `Deprecation`, `Sunset` și `Link`.

---

## 3. Stratul HTTP Centralizat ([apiClient.ts](src/services/apiClient.ts)) & Silent [JWT](https://datatracker.ietf.org/doc/html/rfc7519) Refresh

Toate cele 15 servicii de domeniu folosesc **o singură instanță [Axios](https://axios-http.com/docs/intro)** (`apiClient`, timeout `30s`), ceea ce garantează comportament identic pentru autentificare, reîncercare la expirarea token-ului și normalizarea erorilor.

### 3.1 Diagrama de Secvență: Login, `401` Single-Flight Refresh & Multi-Tab Logout

```mermaid
sequenceDiagram
    actor User as Operator ERP
    participant UI as React SPA (apiClient)
    participant Auth as POST /api/v1/auth/*
    participant API as Protected API (/api/v1/*)
    participant Tabs as Alte Tab-uri (BroadcastChannel)

    User->>UI: Login (username + password + Keep me signed in)
    UI->>Auth: POST /api/v1/auth/login (withCredentials: true)
    Auth-->>UI: 200 OK · Access JWT (30m)<br/>Set-Cookie: trident_refresh_token (HttpOnly, SameSite=Strict, 7d)
    UI->>UI: Salvează Access JWT în localStorage (sau sessionStorage)<br/>Emite event "trident:auth-changed" → încarcă FX live

    Note over UI,API: După 30 min, Access JWT expiră și 3 componente apelează API în paralel
    UI->>API: 3× GET /api/v1/... (Bearer expired-jwt)
    API-->>UI: 3× 401 Unauthorized (RFC 7807 ProblemDetail)

    Note over UI: Single-Flight Mutex (activeRefreshPromise)<br/>Un singur apel /refresh pleacă spre server!
    UI->>Auth: 1× POST /api/v1/auth/refresh (trimite automat Cookie HttpOnly)
    Auth-->>UI: 200 OK · Nou Access JWT + Nou Refresh Cookie (rotație + revocare jti vechi)
    UI->>API: Re-execută transparent toate cele 3 cereri cu noul Bearer JWT
    API-->>UI: 3× 200 OK (utilizatorul nu observă nicio întrerupere)

    User->>UI: Click "Sign Out"
    UI->>Auth: fetch("/api/v1/auth/logout", { keepalive: true, credentials: "include" })
    UI->>Tabs: BroadcastChannel("LOGOUT") → curăță sesiunea în toate tab-urile
    UI->>UI: queryClient.clear() + redirect /login
```

### 3.2 „Keep me signed in” & Protecția Anti-[XSS](https://owasp.org/www-community/attacks/xss/) (`HttpOnly` Cookie)
Implementarea din [authService.ts](src/services/authService.ts) este 100% reală:
- **Bifat (`Keep me signed in = true`):** `auth_token`, `auth_user`, `auth_role` și `auth_user_id` sunt scrise în `localStorage` (sesiunea supraviețuiește închiderii browser-ului, iar refresh-ul silențios reînnoiește access token-ul până la 7 zile).
- **Nebifat (`Keep me signed in = false`):** aceleași chei sunt scrise în `sessionStorage` (sesiunea este ștearsă automat la închiderea tab-ului).
- **Protecția Refresh Token-ului:** Refresh token-ul **nu este salvat în Web Storage**; el trăiește exclusiv în cookie-ul `trident_refresh_token` cu flag-urile `HttpOnly; SameSite=Strict` (și `Secure` în producție), astfel încât un script malițios XSS nu îl poate extrage.

### 3.3 Implementarea Reală din [apiClient.ts](src/services/apiClient.ts)
- **Request Interceptor:** atașează automat `Authorization: Bearer <token>` din `localStorage ?? sessionStorage`.
- **Single-Flight Mutex (`activeRefreshPromise`):** dacă 5 query-uri TanStack primesc simultan `401 Unauthorized` (token expirat), doar **primul** apelează `POST /api/v1/auth/refresh`, iar celelalte 4 așteaptă aceeași promisiune — prevenind revocarea în cursă (*race condition*) cauzată de rotația refresh token-ului pe server.
- **Guard anti-buclă (`_retry` & `isAuthEndpoint`):** cererile de `/auth/login`, `/auth/refresh` și `/auth/logout` nu intră în bucla de refresh, iar fiecare cerere poate fi reîncercată cel mult o dată.

---

## 4. Catalogul Celor 15 Servicii API (`src/services/`)

Fiecare modul din `src/services/` encapsulează apelurile HTTP și tiparea strictă TypeScript (`src/models/*.models.ts`), astfel încât componentele React nu construiesc niciodată URL-uri brute:

| Serviciu Frontend | Endpoint-uri Backend Țintă | Stil API | Responsabilitate |
|---|---|---|---|
| [apiClient.ts](src/services/apiClient.ts) | `/api/**` | Infrastructură HTTP | Instanță Axios, Bearer JWT, Single-Flight Refresh, RFC 7807 parser |
| [authService.ts](src/services/authService.ts) | `/api/v1/auth/*` | Identity & Session | Login, Register, `GET /me`, Impersonate (`ADMIN`), Logout (`keepalive` + `BroadcastChannel`) |
| [comandaService.ts](src/services/comandaService.ts) | `/api/v1/comenzi` | CRUD v1 + CQRS Query | Listare paginată, detalii, creare PO, editare draft (`PUT`/`PATCH`), ștergere, trasabilitate lot, OTIF |
| [comandaWorkflowService.ts](src/services/comandaWorkflowService.ts) | `/api/v1/comenzi/{id}/*` & `/api/workflows/comenzi/*` | Action / Workflow RPC | Aprobare, confirmare furnizor, returnare la draft, planificare lot, expediere AWB, recepție, închidere, anulare, `bulk-aprobare` |
| [nirService.ts](src/services/nirService.ts) | `/api/v1/facturi/nir` | CRUD v1 + State Actions | Listare NIR-uri, contabilizare GL, stornare |
| [facturaService.ts](src/services/facturaService.ts) | `/api/v1/facturi` | CRUD v1 + Actions | Listare facturi & scadente, înregistrare, `PATCH` scadență, `DELETE` neachitate, contestare, rezolvare, override |
| [facturaWorkflowService.ts](src/services/facturaWorkflowService.ts) | `/api/workflows/facturi/{id}/*` | Workflow RPC | Reconciliere 3-Way Matching (PO + NIR + Factură) și autorizare plată |
| [ordinPlataService.ts](src/services/ordinPlataService.ts) | `/api/v1/facturi/ordine-plata` | CRUD v1 + Treasury Actions | Generare OP, aprobare Four-Eyes, transmitere la bancă, reîncercare după respingere, anulare, `bulk-transmitere` |
| [stripePaymentService.ts](src/services/stripePaymentService.ts) | `/api/v1/payments/*` | Payment Gateway | Config Stripe, `POST /create-intent` (sumă calculată pe server), `GET /{pi}/sync` (sincronizare status) |
| [furnizorService.ts](src/services/furnizorService.ts) | `/api/v1/calitate/furnizori` | CRUD v1 + AVL Lifecycle | Master data furnizori (`POST`/`PUT`/`DELETE`), calificare/blocare/reactivare AVL, scorecard |
| [calitateService.ts](src/services/calitateService.ts) | `/api/v1/calitate/*`, `/inspectii`, `/ncr` | Quality & CAPA Actions | Inspecții ISO 2859-1 AQL, verdicte, flux NCR-8D (cauză, acțiune CAPA, escaladare, verificare, redeschidere, închidere) |
| [fxService.ts](src/services/fxService.ts) | `/api/v1/fx/*` | Live FX Engine | `GET /rates?base=...`, `POST /refresh` (BNR XML + ECB), `GET /convert`, helper `tryConvertToBaseCurrency()` |
| [dashboardService.ts](src/services/dashboardService.ts) | `/api/v1/dashboard/summary` | CQRS Read-Model | KPI-uri Control Tower, serii temporale, distribuție statusuri, Action Queue, System Health |
| [metadataService.ts](src/services/metadataService.ts) | `/api/v1/metadata/*` | Declarative Metadata | Dicționarul celor 64 de stări (`InfoBadgePopover`) și diagramele live de pipeline (`/system/help`) |
| [documentService.ts](src/services/documentService.ts) | `/api/v1/documente/*` | Binary DMS (`multipart`) | Upload fișiere (`FormData`), listare pe entitate, download securizat (`Blob`), ștergere |

---

## 5. Separarea Stării: [TanStack Query](https://tanstack.com/query/latest) vs. [Zustand](https://zustand-demo.pmnd.rs/) vs. Contexte React

Pentru a evita duplicarea datelor și erorile de sincronizare, frontend-ul separă strict cele 3 tipuri de stare:

| Tip de Stare | Tehnologie | Fișiere | Ce stochează & Reguli |
|---|---|---|---|
| **Server State** *(Date ERP)* | **TanStack Query v5** | [queryClient.ts](src/lib/queryClient.ts) | Comenzi, facturi, NIR-uri, furnizori, cursuri FX, metadata, dashboard. Config implicit: `staleTime: 5000 ms`, `retry: 1`, `refetchOnWindowFocus: false`. După fiecare mutație (`useMutation`), `onSuccess` invalidează cheile afectate (`invalidateQueries`) astfel încât tabelele, badge-urile din TopBar și MegaMenu să se actualizeze sincron. |
| **UI Preferences** *(Local)* | **Zustand** | [useUiStore.ts](src/store/useUiStore.ts) | Tema (`light` / `dark`), layout-ul de navigare (`sidebar` / `mega`), densitatea grilelor (`compact` / `normal`), Command Palette (`⌘K`) și coada de toast-uri. |
| **Cross-Cutting App Contexts** | **React Context** | [CurrencyContext.tsx](src/context/CurrencyContext.tsx), [BreadcrumbContext.tsx](src/context/BreadcrumbContext.tsx), [TabContext.tsx](src/context/TabContext.tsx) | Moneda activă de raportare + cursurile BNR/ECB (ascultă evenimentul `trident:auth-changed` pentru încărcare instant după login), bookmark-uri fixate (`pins`) și sincronizare multi-tab prin [`BroadcastChannel`](https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API). |

---

## 6. Contractul de Erori [RFC 7807 (`ProblemDetail`)](https://datatracker.ietf.org/doc/html/rfc7807) & Validarea Dublă

Frontend-ul aplică **validare în două straturi**:
1. **Validare Client-Side (Instant):** [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) validează formularele înainte de apelul HTTP (ex. `loginSchema`, `creeazaComandaSchema`, `furnizorSchema`).
2. **Validare Server-Side (Autoritară):** Orice eroare returnată de backend (`400`, `401`, `403`, `404`, `409`, `412`, `423`, `429`, `500`, `502`, `503`) este convertită de [problem-detail.models.ts](src/models/problem-detail.models.ts) (`parseProblemDetail`) într-un obiect tipizat `ProblemDetail` care păstrează `status`, `title`, `detail`, `fieldErrors` și `requestId`.

```mermaid
flowchart LR
    Err["AxiosError (HTTP 4xx / 5xx)"] --> Parser["parseProblemDetail(error)"]
    Parser -->|"status === 400 + fieldErrors"| Form["Afișare erori inline pe câmpuri + banner sumar"]
    Parser -->|"status === 403 / 409 / 412 / 423"| Toast["Toast / Banner contextual cu motivul exact din DDD"]
    Parser -->|"status === 500 / 502 / 503"| Incident["Afișare detail + incidentId / requestId pt. suport"]
```

---

## 7. Integrări Enterprise Speciale (HATEOAS, Stripe, FX Live, Metadata, Health)

1. **[Spring Data REST HATEOAS Explorer](src/views/system/DataRestExplorerView.tsx) (`/system/data-rest`):**
   - Pornește dinamic din `GET /api/data-rest` cu header `Accept: application/hal+json`, traversează `_links` (inclusiv template-urile `{?page,size,sort*,projection}` și `/search/*`), afișează headerele HTTP (`ETag`, `Allow`, `X-Request-Id`), generează comenzi `cURL` și calculează diff live între răspunsuri. Este restricționat la `ROLE_ADMIN` și strict read-only pe backend.
2. **[Stripe Checkout Dialog](src/components/domain/StripeCheckoutDialog.tsx) (`/finance/payment-orders`):**
   - Încarcă dinamic `@stripe/stripe-js` (chunk separat `vendor-stripe`), solicită `POST /api/v1/payments/create-intent` (frontend-ul trimite **doar** `ordinPlataId`, niciodată suma!), confirmă plata prin Stripe Elements și apelează `GET /api/v1/payments/{pi}/sync` ca fallback determinist pe lângă webhook-ul Stripe.
3. **[CurrencyContext](src/context/CurrencyContext.tsx) & [CurrencySelectorButton](src/components/layout/CurrencySelectorButton.tsx):**
   - Interoghează `GET /api/v1/fx/rates?base={reportingCurrency}` (curs oficial BNR XML + failover ECB). Funcția `tryConvertToBaseCurrency()` garantează că nu se adună niciodată sume din valute diferite fără conversie reală — dacă un curs lipsește, UI-ul afișează explicit lipsa conversiei în loc de o sumă falsă.
4. **Metadata Declarativ ([useMetadataDictionary.ts](src/hooks/useMetadataDictionary.ts), [ErpHelpCenterView.tsx](src/views/system/ErpHelpCenterView.tsx)):**
   - Fiecare `StatusBadge` cu butonul `(i)` și toate cele 6 diagrame de pipeline din `/system/help` sunt alimentate din `GET /api/v1/metadata/dictionary` și `GET /api/v1/metadata/workflows` (inclusiv contoarele live din PostgreSQL).
5. **Telemetrie Reală de Conectivitate ([SystemHealthBadge.tsx](src/components/layout/SystemHealthBadge.tsx)):**
   - Interoghează periodic `/actuator/health` (prin proxy în dev) și afișează `API Online` doar când backend-ul răspunde real `200 OK` cu `status: "UP"`, respectiv `API Unreachable` când backend-ul este oprit (zero indicatori statici/fictivi).

---

## 8. Optimizare Build (`manualChunks`) & Checklist de Producție

- **Code Splitting & Lazy Loading:** Rutele din [AppRouter.tsx](src/routes/AppRouter.tsx) sunt încărcate cu `React.lazy` + `Suspense`, iar [vite.config.ts](vite.config.ts) separă bibliotecile mari în chunk-uri dedicate (`vendor-react`, `vendor-tanstack`, `vendor-forms`, `vendor-radix`, `vendor-icons`, `vendor-stripe`), menținând bundle-ul principal la ~273 kB (~76 kB gzip).
- **Checklist înainte de deploy în producție:**
  1. Setează `VITE_API_BASE_URL` către originea HTTPS a backend-ului (sau servește SPA + API prin același reverse proxy Nginx sub `/api`).
  2. Configurează `CORS_ALLOWED_ORIGIN_PATTERNS` în backend exact pe domeniul de producție (fără `*`).
  3. Activează profilul Spring `prod` (`security.auth.expose-refresh-token-in-body=false`, cookie `Secure; HttpOnly; SameSite=Strict`, `JWT_SECRET` ≥ 256 biți).
  4. Verifică cu `npm run typecheck && npm run lint && npm run build` (inclusiv testele unitare `npm test` și E2E).
