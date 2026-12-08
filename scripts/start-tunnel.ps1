# Axiom Scholar - Quick Cloudflare Tunnel Launcher (Windows PowerShell)
# Requires `cloudflared` installed: winget install --id Cloudflare.cloudflared

param(
    [string]$TunnelName = ""
)

$ErrorActionPreference = "Stop"

if (-not (Get-Command cloudflared -ErrorAction SilentlyContinue)) {
    Write-Error "cloudflared is not installed. Install it with: winget install --id Cloudflare.cloudflared"
    exit 1
}

if ($TunnelName -ne "") {
    Write-Host "==> Starting named Cloudflare Tunnel '$TunnelName' -> http://127.0.0.1:3000 ..." -ForegroundColor Cyan
    cloudflared tunnel run $TunnelName
} else {
    Write-Host "==> Starting temporary Quick Tunnel (trycloudflare.com HTTPS URL) -> http://127.0.0.1:3000 ..." -ForegroundColor Cyan
    Write-Host "    For a permanent custom domain, pass -TunnelName <your-tunnel-name>" -ForegroundColor Yellow
    cloudflared tunnel --url http://127.0.0.1:3000
}
