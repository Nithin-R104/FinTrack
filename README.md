# FinTrack — Enterprise Personal Finance Management System

> **Course**: Database Systems & BCSE307L | **Faculty Evaluator**: Dr. Deepika J  
> **School of Computer Science and Engineering, VIT Vellore**  
> **Team Members**: Ajitesh Mohan, Nithin R, Aditya  
> **Live Deployment**: [FinTrack on Vercel](https://vercel.com)

---

## 1. Project Overview

**FinTrack** is an institutional-grade, full-stack personal finance and wealth telemetry platform. It provides an auditable, double-entry transaction timeline, dynamic category budget compliance, milestone savings goals, bank statement parsing, and real-time financial health analytics.

### Key Architectural Pillars
- **Database Engine**: PostgreSQL with 12 normalized relational tables (3NF).
- **Advanced DB Objects**: SQL Views (`v_category_monthly_summary`), Stored Procedures (`sp_reconcile_account_balance`), and Database Triggers (`trg_sync_account_balance`).
- **ORM Layer**: Prisma ORM 7 with native PostgreSQL adapter (`@prisma/adapter-pg`).
- **Frontend Client**: React 19 SPA powered by Vite, featuring a responsive fintech dark-slate design system.
- **Backend API**: Node.js & Express.js REST API with JWT Bearer authentication and Role-Based Access Control (`admin` / `user`).

---

## 2. Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, Vite, React Router v7, Lucide Icons, Vanilla CSS |
| **Backend** | Node.js, Express.js |
| **Database** | PostgreSQL |
| **ORM** | Prisma ORM 7 (`@prisma/client`, `@prisma/adapter-pg`) |
| **Security** | Salted `scrypt` password hashing, JWT Bearer tokens, Role-Based Access Control |
| **Hosting & Deployment** | Vercel (Frontend), PostgreSQL (Local / Supabase) |

---

## 3. Project Structure

```
FinTrack/
├── backend/
│   ├── index.js                     # Express REST API gateway & route handlers
│   ├── db.js                        # Prisma Client & PostgreSQL pool connection
│   ├── prisma/
│   │   ├── schema.prisma            # 12-table relational Prisma schema
│   │   ├── migrations/              # Database views, procedures & triggers
│   │   └── seed.js                  # Initial database seeding script
│   └── services/                    # Financial telemetry & AI advisor logic
├── finance-platform-frontend v2/
│   ├── src/
│   │   ├── App.jsx                  # Main application routes
│   │   ├── api.js                   # Centralized Axios API client
│   │   ├── pages/                   # Dashboard, Transactions, Budgets, Goals, Reports
│   │   ├── components/              # Layout, Sidebar, Topbar, Modals
│   │   └── context/AuthContext.jsx  # Global JWT auth session provider
│   ├── vercel.json                  # Vercel SPA client-side routing configuration
│   └── package.json
├── docs/
│   ├── DATABASE_DESIGN.md           # ER Diagram, Relational Schema, Data Dictionary, 3NF Proof
│   └── PROJECT_PLANNING.md          # Academic proposal, Problem Statement, Scope, Gantt Chart
├── backup_db.bat                    # Automated PostgreSQL pg_dump script
├── restore_db.bat                   # Automated PostgreSQL pg_restore script
├── open_database_studio.bat         # 1-click Prisma Studio database GUI launcher
└── start_fintrack_all.bat           # 1-click full platform launcher
```

---

## 4. Local Installation & Execution

### Prerequisites
- **Node.js**: v20 or higher
- **PostgreSQL**: Local server or cloud connection (port 5432)

### Step 1: Database Setup
```bash
cd backend
npm install
npx prisma db push
node prisma/seed.js
```

### Step 2: Start Backend Server
```bash
cd backend
npm start
# Server runs on http://localhost:5000
```

### Step 3: Start Frontend Client
```bash
cd "finance-platform-frontend v2"
npm install
npm run dev
# Application runs on http://localhost:5173
```

---

## 5. Deployment Guide (Vercel)

1. Push your latest code to your GitHub branch (`ajitesh2` / `main`).
2. Log in to [Vercel](https://vercel.com) and click **"Add New Project"**.
3. Import your **FinTrack** repository.
4. In the **Configure Project** screen:
   - **Framework Preset**: `Vite`
   - **Root Directory**: Click "Edit" and choose `finance-platform-frontend v2`.
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Under **Environment Variables**, add:
   - `VITE_API_URL`: Your live backend URL (e.g. `https://your-backend.onrender.com`).
6. Click **Deploy**. Vercel will build the frontend and provide your global HTTPS live URL.

---

## 6. Database Backup & Recovery

- **Backup**: Double-click [`backup_db.bat`](./backup_db.bat) or run:
  ```bash
  pg_dump -h localhost -p 5432 -U postgres -F c -b -v -f "fintrack_backup.dump" template1
  ```
- **Restore**: Double-click [`restore_db.bat`](./restore_db.bat) or run:
  ```bash
  pg_restore -h localhost -p 5432 -U postgres -d template1 -v "fintrack_backup.dump"
  ```



