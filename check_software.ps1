Write-Host "=== FINTRACK SOFTWARE & DEPENDENCY CHECK ===" -ForegroundColor Cyan

Write-Host "`n1. System Software:" -ForegroundColor Yellow
Write-Host ("  Node.js:  " + (node -v))
Write-Host ("  npm:      " + (npm -v))
Write-Host ("  Git:      " + (git --version))

Write-Host "`n2. Project Download Folders:" -ForegroundColor Yellow
if (Test-Path "c:\Users\Ajitesh Mohan\OneDrive\Desktop\FinTrack\backend\node_modules") {
    Write-Host "  Backend Packages:   DOWNLOADED (node_modules exists)" -ForegroundColor Green
} else {
    Write-Host "  Backend Packages:   MISSING" -ForegroundColor Red
}

if (Test-Path "c:\Users\Ajitesh Mohan\OneDrive\Desktop\FinTrack\finance-platform-frontend v2\node_modules") {
    Write-Host "  Frontend Packages:  DOWNLOADED (node_modules exists)" -ForegroundColor Green
} else {
    Write-Host "  Frontend Packages:  MISSING" -ForegroundColor Red
}

if (Test-Path "c:\Users\Ajitesh Mohan\OneDrive\Desktop\FinTrack\backend\generated\prisma") {
    Write-Host "  Prisma Client:      GENERATED & READY" -ForegroundColor Green
} else {
    Write-Host "  Prisma Client:      MISSING" -ForegroundColor Red
}

Write-Host "`n============================================" -ForegroundColor Cyan
