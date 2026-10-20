@echo off
title FinTrack PostgreSQL Restore Utility
echo ========================================================
echo          FinTrack PostgreSQL Database Restore
echo          Database Systems Lab (BCSE307L)
echo ========================================================
echo.

set DB_HOST=localhost
set DB_PORT=5432
set DB_USER=postgres
set DB_NAME=template1

set /p DUMP_FILE="Enter dump file to restore (e.g. fintrack_backup_20261021.dump): "

if not exist "%DUMP_FILE%" (
    echo [ERROR] File "%DUMP_FILE%" not found!
    pause
    exit /b 1
)

echo Restoring [%DUMP_FILE%] into [%DB_NAME%]...
pg_restore -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -v "%DUMP_FILE%"

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================================
    echo [SUCCESS] Database restored successfully.
    echo ========================================================
) else (
    echo.
    echo [NOTICE] Restore completed with code %ERRORLEVEL%.
)
echo.
pause
