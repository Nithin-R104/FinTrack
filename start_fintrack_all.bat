@echo off
title FinTrack Full Platform Launcher
echo ========================================================
echo          Starting All FinTrack Services
echo ========================================================
echo.
cd /d "%~dp0"

echo [1/3] Starting Local PostgreSQL (port 5432)...
start "FinTrack DB" /min cmd /c "cd backend && npx prisma dev -P 5432"
timeout /t 3 /nobreak >nul

echo [2/3] Starting Express Backend (port 5000)...
start "FinTrack Backend" /min cmd /c "cd backend && node index.js"
timeout /t 2 /nobreak >nul

echo [3/3] Starting React / Vite Frontend (port 5173)...
start "FinTrack Frontend" /min cmd /c "cd \"finance-platform-frontend v2\" && npm run dev"
timeout /t 3 /nobreak >nul

echo.
echo Opening FinTrack in your default browser...
start http://localhost:5173
echo.
echo ========================================================
echo FinTrack is running at http://localhost:5173
echo Backend API at http://localhost:5000
echo ========================================================
pause
