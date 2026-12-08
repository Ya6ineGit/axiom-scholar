# Axiom Scholar - Production Build & Launch Script (Windows PowerShell)
# Binds to 0.0.0.0:3000 so local LAN or Cloudflare Tunnel can reach the production server.

$ErrorActionPreference = "Stop"

Write-Host "==> Checking Node.js installation..." -ForegroundColor Cyan
node -v

if (-not (Test-Path ".env.local") -and -not (Test-Path ".env")) {
    Write-Host "WARNING: No .env or .env.local found. Creating .env.local from .env.example..." -ForegroundColor Yellow
    Copy-Item ".env.example" ".env.local"
}

Write-Host "==> Building production bundle..." -ForegroundColor Cyan
npm run build

Write-Host "==> Starting Axiom Scholar production server on http://0.0.0.0:3000 ..." -ForegroundColor Green
Write-Host "    Press Ctrl+C to stop the server." -ForegroundColor Gray
npm run start
