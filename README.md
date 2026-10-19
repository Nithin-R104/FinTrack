# FinTrack — Autonomous Personal Finance Platform

> A modern, institutional-grade personal finance management system engineered with React 19, Express 5, Prisma ORM, and PostgreSQL.

---

## 🌟 Key Features

- **Executive Financial Dashboard**: Real-time net worth calculation, monthly inflow/outflow metrics, cash flow trends, and financial health scoring.
- **Full Ledger Transaction Management**: Comprehensive CRUD operations, category filtering, search, and type-based accounting.
- **Budget Tracking & Utilization**: Dynamic category-level spending limits with automated progress calculation and over-budget alerting.
- **Target Savings Milestones**: Goal tracking with target dates, visual completion percentages, and fast deposit contributions.
- **Statement & Receipt Ingestion**: Automated CSV statement parsing and OCR ingestion directly into primary ledger records.
- **Financial Analytics & Audits**: Month-by-month financial statements, category distributions, and downloadable text/CSV audit reports.
- **AI Financial Advisor**: Context-grounded advisory grounded in live database balances, spending habits, and budget thresholds.
- **Secure Authentication**: User registration and login flow with session storage and role-ready database schema.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 8, React Router DOM 7, Lucide Icons, CSS3 Design Tokens |
| **Backend** | Node.js (v24+), Express 5.2.1, CommonJS |
| **Database & ORM** | PostgreSQL 18, Prisma ORM 7.10.0 (`@prisma/client`, `@prisma/adapter-pg`, `pg`) |
| **File Processing** | Multer 2.x, native CSV stream parser |

---

## 📋 Prerequisites

Ensure the following tools are installed on your Windows computer:
1. **Node.js** (v18+ or v24+ recommended): [https://nodejs.org](https://nodejs.org)
2. **npm** (v10+ or v11+ included with Node)
3. **PostgreSQL** or **Prisma Dev Postgres**:
   - FinTrack includes built-in support for Prisma Postgres (`npx prisma dev`), requiring zero external database installations.
   - Alternatively, use standard PostgreSQL on port 5432.

---

## 🚀 Quick Start Guide (PowerShell)

### 1. Database & Backend Configuration

Open a PowerShell terminal in the `backend/` directory:

```powershell
cd "c:\Users\Ajitesh Mohan\OneDrive\Desktop\FinTrack\backend"

# 1. Install dependencies
npm install

# 2. Configure environment file
# (Copy from .env.example or create .env)
Copy-Item .env.example .env

# 3. Start the local Prisma PostgreSQL dev server (runs on port 5432)
# In Terminal 1:
npm run db:dev

# 4. Generate the Prisma Client and sync the database schema
# In Terminal 2:
npm run db:generate
npm run db:push

# 5. Seed initial accounts, categories, budgets, and sample transactions
npm run db:seed

# 6. Start the Express API server (runs on http://localhost:5000)
npm run dev
```

### 2. Frontend Startup

Open a second PowerShell terminal in `finance-platform-frontend v2/`:

```powershell
cd "c:\Users\Ajitesh Mohan\OneDrive\Desktop\FinTrack\finance-platform-frontend v2"

# 1. Install frontend dependencies
npm install

# 2. Run the Vite development server (runs on http://localhost:5173)
npm run dev
```

### 3. Accessing the Application

- **Frontend Application**: [http://localhost:5173](http://localhost:5173)
- **Backend API Server**: [http://localhost:5000](http://localhost:5000)
- **API Health Check**: [http://localhost:5000/api/health](http://localhost:5000/api/health)

---

## 🔐 Demo Credentials

To test the application immediately without registration:
- **Email**: `ajitesh@example.com`
- **Password**: `password123`
*(Or click **"Sign In as Ajitesh Mohan"** on the Login screen for 1-click access)*

---

## 🧪 Automated Testing

To run the full end-to-end API integration test suite:

```powershell
cd "c:\Users\Ajitesh Mohan\OneDrive\Desktop\FinTrack"
node test_suite.js
```

To run linting and production build verification:

```powershell
cd "finance-platform-frontend v2"
npm run lint
npm run build
```

---

## 📡 API Endpoints Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Service and database connectivity health check |
| `POST` | `/api/auth/login` | User authentication |
| `POST` | `/api/auth/register` | New user registration and account initialization |
| `GET` | `/api/dashboard/summary` | Real-time aggregated balance, income, expenses, and cashflow |
| `GET` | `/api/transactions` | Query and filter ledger transactions |
| `POST` | `/api/transactions` | Record new transaction and update balance |
| `PUT` | `/api/transactions/:id` | Modify transaction entry |
| `DELETE` | `/api/transactions/:id` | Delete transaction entry |
| `GET` | `/api/budgets` | Retrieve category budgets with live spent calculations |
| `POST` | `/api/budgets` | Define new spending budget |
| `PUT` | `/api/budgets/:id` | Adjust budget limits |
| `DELETE` | `/api/budgets/:id` | Remove budget target |
| `GET` | `/api/savings-goals` | Retrieve savings goals with progress percentages |
| `POST` | `/api/savings-goals` | Create savings goal |
| `PUT` | `/api/savings-goals/:id` | Update target or add deposit contribution |
| `DELETE` | `/api/savings-goals/:id` | Delete savings goal |
| `GET` | `/api/reports/monthly` | Retrieve categorized monthly financial statements |
| `POST` | `/api/upload` | Ingest CSV statement or receipt upload |
| `GET` | `/api/upload/history` | Audit log of processed statements |
| `GET` | `/api/advisor/history` | Chronological advisory chat log |
| `POST` | `/api/advisor/chat` | AI conversation grounded in live financial metrics |
