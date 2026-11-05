# FinTrack

## Project Description

FinTrack is a personal finance platform for managing accounts, transactions, budgets, and savings goals. It provides financial health insights and a Phi-4-mini AI advisor, with JWT authentication and role-based access for users and administrators.

## Installation Steps

1. Install Git, Node.js 22.12 or later, and PostgreSQL (or use a Supabase database).
2. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/Nithin-R104/FinTrack.git
   cd FinTrack/backend
   npm install
   cd "../finance-platform-frontend v2"
   npm install
   ```

3. Create `backend/.env`:

   ```dotenv
   DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/finance_platform
   JWT_SECRET=replace_with_a_long_random_secret
   OLLAMA_BASE_URL=http://localhost:11434
   OLLAMA_MODEL=phi4-mini:latest
   AI_TIMEOUT_MS=180000
   ```

   For a protected hosted model, use its HTTPS URL and add `OLLAMA_API_KEY` with the endpoint's bearer key.

4. Create `finance-platform-frontend v2/.env`:

   ```dotenv
   VITE_API_URL=http://localhost:5000
   ```

5. Initialize the database from `backend/`:

   ```bash
   npx prisma db push --config prisma7.config.ts
   ```

## Technology Stack

- Frontend: React, Vite, React Router, CSS.
- Backend: Node.js, Express, Prisma ORM.
- Database: PostgreSQL / Supabase.
- Authentication: JWT, scrypt password hashing, role-based access control.
- AI: Ollama and Phi-4-mini, hosted on AWS EC2 through a protected ngrok tunnel.
- Hosting: Vercel frontend and Render backend.

## Execution Steps

1. Start the backend:

   ```bash
   cd backend
   npm start
   ```

2. In a second terminal, start the frontend:

   ```bash
   cd "finance-platform-frontend v2"
   npm run dev
   ```

3. Open the URL displayed by Vite, usually `http://localhost:5173`.
4. For local AI, install Ollama, run `ollama pull phi4-mini:latest`, and keep Ollama running. For hosted AI, keep the configured AWS Ollama and ngrok services running.
