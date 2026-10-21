# FinTrack — System Architecture, Audit & Handover Report

**Project Name:** FinTrack — Personal Finance Management Platform  
**Target Environment:** Academic Database Systems Laboratory (BCSE307L) & Production Deployment  
**Repository Branch:** `ajitesh2` (strictly isolated from `main`)  
**Database Engine:** PostgreSQL (Supabase Cloud Managed Instance)  
**Backend Framework:** Node.js v24 / Express 5 with Prisma 7 ORM (`@prisma/adapter-pg`)  
**Frontend Framework:** React 19 / Vite / React Router DOM  
**Hosting Platforms:** Render (Backend API) & Vercel (Frontend Web Application)  

---

## 1. Executive Summary & Root Cause Analysis

### Identified Critical Issues & Solutions

1. **Supabase IPv6 Resolution Failure (`getaddrinfo ENOTFOUND`)**
   - *Problem:* Supabase default database hostnames (`db.<project-ref>.supabase.co`) only provide IPv6 DNS `AAAA` records. When deployed on IPv4-only hosting environments (including Render standard instances and local Windows networks without IPv6 default gateways), connection attempts failed immediately with `getaddrinfo ENOTFOUND`.
   - *Solution:* Implemented automated DNS and connection pooler rewriting in `backend/db.js`. If a direct Supabase host is provided, the backend automatically redirects traffic to Supabase's multi-tenant IPv4 pooler (`aws-0-ap-southeast-2.pooler.supabase.com:5432`) and prefixes the username with the project reference (`postgres.<project-ref>`).

2. **Password URL Encoding Collision (`28P01: password authentication failed`)**
   - *Problem:* The production database password contained a `%23` character. The standard PostgreSQL connection URI parser parsed `%23` as a `#` symbol, truncating the password and resulting in authentication failure code `28P01`.
   - *Solution:* Added an automated sanitization regular expression in `backend/db.js` that inspects connection strings for unencoded `%23` characters and converts them to `%2523`. This prevents password corruption across all environments without breaking raw passwords.

3. **SSL Certificate Chain Mismatch (`rejectUnauthorized`)**
   - *Problem:* Supabase terminates SSL using custom certificates. When `?sslmode=require` was present in the connection string, the Node `pg` driver enforced strict CA validation (`verify-full`), throwing certificate validation errors.
   - *Solution:* Configured `pg.Pool` with `ssl: { rejectUnauthorized: false }` and safely stripped strict `?sslmode=` query parameters, preserving wire encryption while tolerating intermediate provider certificates.

4. **Vercel Single-Page Application (SPA) 404 Routing Error**
   - *Problem:* Direct navigation or refreshing sub-routes (such as `/dashboard`, `/transactions`, `/budgets`) on Vercel returned HTTP 404 because the static web server sought corresponding directory HTML files.
   - *Solution:* Added `finance-platform-frontend v2/vercel.json` with an SPA rewrite rule routing `/(.*)` to `/index.html`.

5. **AI Service Production Resilience**
   - *Problem:* In local development, an optional Ollama LLM was used for financial advice. In production (where local Ollama is absent), AI requests previously risk hanging or throwing unhandled rejections.
   - *Solution:* Validated and hardened `backend/services/aiService.js` fallback mechanisms (`buildFallbackSummary`, `generateFallbackChatReply`) to deterministically calculate financial advice using true user ledger cash flows when Ollama is unreachable.

---

## 2. DBMS Academic Compliance Matrix (Faculty Grading Alignment)

| Section | Required Feature | Academic Value | Implementation Status | Verification Proof |
| :--- | :--- | :--- | :--- | :--- |
| **A. Planning** | Academic Proposal, Objectives, Scope, Gantt Chart | 2 Marks | **Complete** | Documented in `docs/PROJECT_PLANNING.md` and `README.md`. |
| **B. DB Design** | ER Diagram, 8+ Related Tables, 3NF Normalization | 6 Marks | **Complete** | Documented in `docs/DATABASE_DESIGN.md` (Mermaid ERD, relational schema, 3NF proofs). |
| **C. DB Implementation** | PostgreSQL Tables, Foreign Keys, CRUD, ORM Interaction | 8 Marks | **Complete** | 12 tables in Supabase PostgreSQL; Prisma 7 with `@prisma/adapter-pg`. |
| **C. DB Implementation** | Database Views (`v_category_monthly_summary`) | Included | **Complete** | Defined in `backend/prisma/migrations/dbms_objects.sql`. |
| **C. DB Implementation** | Stored Procedures (`sp_reconcile_account_balance`) | Included | **Complete** | Defined in `backend/prisma/migrations/dbms_objects.sql`. |
| **C. DB Implementation** | Database Triggers (`trg_sync_account_balance`) | Included | **Complete** | Real-time balance sync trigger on `transactions` table. |
| **D. Application** | React Frontend, Responsive UI, Search, Filtering | 4 Marks | **Complete** | `finance-platform-frontend v2` (React 19 + Vite), fully styled. |
| **E. Security & RBAC** | Password Hashing, JWT Auth, Two Roles (`user`/`admin`) | 5 Marks | **Complete** | Scrypt hashing, JWT Bearer tokens, RBAC guard middleware on `/api/admin/*`. |
| **F. Dev Practices** | Git branch isolation, automated tests, clean commits | 5 Marks | **Complete** | Isolated work on `ajitesh2`, `test_backend_routes.js` automated suite. |

---

## 3. Verified Backend API Endpoints

All endpoints verified against live Supabase PostgreSQL:

- `GET /api/db-health` -> `{"database":"connected"}` (200 OK)
- `POST /api/login` -> Returns JWT token and user profile (200 OK)
- `GET /api/me` -> Validates session and returns authenticated identity (200 OK)
- `GET /api/accounts` -> Retrieves user financial accounts (200 OK)
- `GET /api/transactions` -> Lists paginated and filtered ledger items (200 OK)
- `GET /api/budgets` -> Retrieves category budget allocations (200 OK)
- `GET /api/savings-goals` -> Retrieves user savings targets (200 OK)
- `GET /api/financial-health` -> Computes debt-to-savings ratios and health scores (200 OK)
- `POST /api/advisor/chat` -> AI/rule-based natural language financial advisor (200 OK)
- `GET /api/admin/stats` -> Guarded endpoint; returns 403 Forbidden for standard users and 200 OK for admin role (RBAC verified).

---

## 4. Deployment Instructions

### Backend (Render)
1. In Render Dashboard, select the FinTrack Backend web service.
2. In **Environment Variables**:
   - Ensure `DATABASE_URL` is set to the Supabase connection pooler URL:
     `postgresql://postgres.vetylfftowkmfsaivhpt:[YOUR-PASSWORD]@aws-0-ap-southeast-2.pooler.supabase.com:5432/postgres`
   - Set `JWT_SECRET` to the configured production secret.
   - Set `PORT` to `5000` (or leave default).
3. Set **Build Command**: `npm install`
4. Set **Start Command**: `npm start`
5. Ensure Render is deployed from branch `ajitesh2`.

### Frontend (Vercel)
1. In Vercel Dashboard, import the repository `Nithin-R104/FinTrack` (or connect via GitHub).
2. Configure **Root Directory**: `finance-platform-frontend v2`
3. Configure **Framework Preset**: `Vite`
4. In **Environment Variables**:
   - Add `VITE_API_URL` = `https://fintrack-backend-o3v6.onrender.com`
5. Deploy. The included `vercel.json` ensures all deep routes correctly resolve to `index.html`.

---

## 5. Repository Protection Notice
- The `main` branch has remained untouched. All modifications have been committed strictly to `ajitesh2`.
- No plaintext credentials, secrets, or `.env` files are tracked in version control.
