@echo off
title FinTrack Database Studio
echo ========================================================
echo          FinTrack Database & Studio Launcher
echo ========================================================
echo.
cd /d "%~dp0backend"

echo [1/2] Ensuring local Prisma PostgreSQL is running on port 5432...
start "FinTrack PostgreSQL" /min cmd /c "npx prisma dev -P 5432"

timeout /t 3 /nobreak >nul

echo [2/2] Starting Prisma Studio on port 5555...
start "FinTrack Studio" /min cmd /c "npx prisma studio -p 5555"

timeout /t 2 /nobreak >nul

echo.
echo Opening Prisma Studio in your default browser...
start http://localhost:5555/#view=table
echo.
echo ========================================================
echo Studio is open at http://localhost:5555/#view=table
echo You can minimize this window.
echo ========================================================
pause
