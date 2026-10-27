# FinTrack — Academic Project Proposal & Planning Document

**Course**: Database Systems & BCSE307L  
**Class Number**: VL2026270104071 / VL2026270104074  
**Faculty Evaluator**: Dr. Deepika J  
**Programme**: B.Tech  
**Academic Year**: Fall Semester 2026-2027  

---

## 1. Project Title
**FinTrack: Enterprise Personal Wealth Telemetry & Multi-Tier Relational Finance Platform**

---

## 2. Problem Statement
Modern personal financial management is hindered by fragmented banking accounts, decentralized debit cards, and error-prone spreadsheets that lack real-time constraint enforcement, automated statement parsing, and transaction classification. Individuals struggle to maintain budget adherence, forecast upcoming cash flows, and measure holistic fiscal wellness. 

**FinTrack** addresses this challenge by providing an auditable, relational database management system designed with 12 normalized tables, strict referential integrity, automated trigger-based ledger reconciliation, and a modern responsive dashboard that converts raw cash flows into actionable intelligence.

---

## 3. Objectives
1. **Relational Integrity**: Enforce double-entry accounting rules, foreign key cascades, and check constraints to prevent orphaned financial records.
2. **Automated Reconciliation**: Implement PostgreSQL triggers and stored procedures to automatically calculate account balances from historical income/expense records.
3. **Budgetary Compliance**: Enable dynamic budget tracking where spending progress is computed directly from live transaction feeds.
4. **Role-Based Access Control**: Implement distinct `admin` and `user` privilege tiers within a unified user entity.
5. **Data Analytics**: Provide pre-aggregated database views and time-series visual reports for spending analysis.

---

## 4. Scope
* **In-Scope**: User authentication (scrypt/bcrypt, JWT), multi-account ledger, category taxonomy, transaction CRUD with search and filtering, dynamic budget calculations, milestone savings goals, bank statement ingestion, database views, and automated database backups.
* **Out-of-Scope**: Direct external SWIFT/banking API transfers (handled via statement ingestion).

---

## 5. Team Members & Responsibilities

| Team Member | Role | Key Responsibilities |
| :--- | :--- | :--- |
| **Ajitesh Mohan** | Project Lead & Full-Stack Developer | Database Schema Architecture, Prisma ORM Integration, React Frontend Architecture, Vercel & Cloud Deployment. |
| **Nithin R** | Backend & Database Engineer | REST API Controllers, PostgreSQL Stored Procedures, Triggers, Database Views, Backup & Recovery. |
| **Aditya** | Security & Analytics Engineer | Authentication & RBAC (JWT, Password Hashing), Financial Health Telemetry, AI Copilot Integration. |

---

## 6. Technology Stack

* **Frontend**: React 19 (SPA), Vite, React Router v7, Vanilla CSS Design System, Lucide Icons.
* **Backend**: Node.js, Express.js REST API.
* **Database**: PostgreSQL (Relational Database Management System).
* **ORM**: Prisma ORM 7 with `@prisma/adapter-pg`.
* **Security**: Salted `scrypt`/`bcrypt` password hashing, JWT Bearer Token authorization.
* **Deployment**: Vercel (Frontend), PostgreSQL (Local / Supabase Managed Cloud).

---

## 7. Major Deliverables
1. **Relational Database**: 12 tables normalized to 3NF with constraints and foreign key cascades.
2. **Database Objects**: SQL Views (`v_category_monthly_summary`), Stored Procedure (`sp_reconcile_account_balance`), and Trigger (`trg_sync_account_balance`).
3. **Web Application**: Responsive React dashboard with login, transactions ledger, budget monitoring, and reports.
4. **Documentation**: ER Diagram, Data Dictionary, 3NF Proof, and Backup/Restore scripts.

---

## 8. Project Timeline (Gantt Chart)

```mermaid
gantt
    title FinTrack Development & Submission Schedule
    dateFormat  YYYY-MM-DD
    section Phase 1: Requirements & DB Design
    Requirements Analysis & Problem Formulation :done, 2026-10-01, 4d
    ER Diagram & 3NF Normalization             :done, 2026-10-05, 5d
    PostgreSQL Schema Creation & Prisma Sync    :done, 2026-10-10, 4d
    section Phase 2: Implementation & Core Engine
    Backend REST API & CRUD Operations          :done, 2026-10-14, 4d
    Stored Procedures, Views & Triggers         :done, 2026-10-18, 2d
    React 19 Frontend & Dashboard Integration   :done, 2026-10-19, 3d
    section Phase 3: Security, RBAC & Deployment
    Password Hashing & 2-Role RBAC              :done, 2026-10-21, 2d
    Vercel Deployment & Cloud DB Configuration  :active, 2026-10-23, 2d
    Final Evaluation Dry Run & Lab Viva         :2026-10-25, 2d
```
