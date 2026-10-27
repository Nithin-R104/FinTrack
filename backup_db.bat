@echo off
title FinTrack PostgreSQL Backup Utility
echo ========================================================
echo          FinTrack PostgreSQL Database Backup
echo          Database Systems Lab (BCSE307L)
echo ========================================================
echo.

set DB_HOST=localhost
set DB_PORT=5432
set DB_USER=postgres
set DB_NAME=template1
set BACKUP_FILE=fintrack_backup_%date:~-4,4%%date:~-10,2%%date:~-7,2%_%time:~0,2%%time:~3,2%.dump
set BACKUP_FILE=%BACKUP_FILE: =0%

echo Dumping database [%DB_NAME%] to [%BACKUP_FILE%]...
pg_dump -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -F c -b -v -f "%BACKUP_FILE%" %DB_NAME%

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================================
    echo [SUCCESS] Backup created successfully: %BACKUP_FILE%
    echo ========================================================
) else (
    echo.
    echo [ERROR] Backup failed. Ensure PostgreSQL is running on port %DB_PORT%.
)
echo.
pause
