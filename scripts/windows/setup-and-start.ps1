<#
.SYNOPSIS
  ENTERPRISE LTD. ERP Suite — Windows PC Local Server Setup & Startup Script
.DESCRIPTION
  Verifies Docker, generates .env with a secure random JWT_SECRET if missing,
  opens Windows Firewall TCP Port 8080 for Office LAN access, starts all containers,
  and prints local + LAN access URLs.
#>

$ErrorActionPreference = "Stop"

$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
Set-Location $RepoRoot

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " ENTERPRISE LTD. ERP Suite — Windows Local Server Starter " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Verify Docker CLI & Daemon
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] Docker Desktop is not installed or not in PATH." -ForegroundColor Red
    Write-Host "Download Docker Desktop for Windows from: https://www.docker.com/products/docker-desktop/" -ForegroundColor Yellow
    exit 1
}

try {
    docker info | Out-Null
} catch {
    Write-Host "[ERROR] Docker Desktop is installed but not running. Please start Docker Desktop first." -ForegroundColor Red
    exit 1
}

# 2. Create .env if missing (with strong random JWT_SECRET)
$EnvFile = Join-Path $RepoRoot ".env"
if (-not (Test-Path $EnvFile)) {
    $Bytes = New-Object byte[] 32
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($Bytes)
    $JwtSecret = ([System.BitConverter]::ToString($Bytes) -replace "-", "").ToLower()

    $EnvContent = @"
POSTGRES_DB=enterprise_erp
POSTGRES_USER=erp_admin
POSTGRES_PASSWORD=EnterpriseErp2026!Secure
POSTGRES_PORT=5432

NODE_ENV=production
API_PORT=4000
WEB_PORT=5173
NGINX_PORT=8080

JWT_SECRET=$JwtSecret
JWT_EXPIRES_IN=12h
DEFAULT_FX_USD_BDT=120.00
VITE_API_BASE_URL=/api/v1
"@
    Set-Content -Path $EnvFile -Value $EnvContent -Encoding UTF8
    Write-Host "[OK] Created .env with a secure 64-char random JWT_SECRET." -ForegroundColor Green
} else {
    Write-Host "[OK] Existing .env found — preserving your configuration." -ForegroundColor Green
}

# 3. Allow LAN access on TCP Port 8080 via Windows Firewall (when running as Admin)
$IsAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if ($IsAdmin) {
    $RuleName = "Enterprise ERP Suite (HTTP 8080)"
    if (-not (Get-NetFirewallRule -DisplayName $RuleName -ErrorAction SilentlyContinue)) {
        New-NetFirewallRule -DisplayName $RuleName -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow | Out-Null
        Write-Host "[OK] Windows Firewall rule added for TCP Port 8080 (Office LAN)." -ForegroundColor Green
    } else {
        Write-Host "[OK] Windows Firewall rule for TCP Port 8080 already exists." -ForegroundColor Green
    }
} else {
    Write-Host "[NOTE] Run PowerShell as Administrator once to auto-open Firewall Port 8080 for other PCs/Phones on LAN." -ForegroundColor Yellow
}

# 4. Launch Docker Compose stack (PostgreSQL 16 + API + Web + Nginx)
Write-Host "[INFO] Starting PostgreSQL 16, API, Web, and Nginx containers..." -ForegroundColor Cyan
docker compose up -d

# 5. Detect Windows PC LAN IPv4 address
$LanIp = (Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" -and $_.PrefixOrigin -ne "WellKnown" } |
    Select-Object -First 1 -ExpandProperty IPAddress)

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Green
Write-Host " ENTERPRISE LTD. ERP Suite is RUNNING!" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host " This PC URL   : http://127.0.0.1:8080" -ForegroundColor White
if ($LanIp) {
    Write-Host " Office LAN URL: http://$LanIp`:8080  (Open on POS / Phones / Staff PCs)" -ForegroundColor Cyan
}
Write-Host " API Health    : http://127.0.0.1:8080/api/v1/health" -ForegroundColor White
Write-Host ""
Write-Host "Tip: First boot may take 30-60 seconds while npm installs dependencies inside containers." -ForegroundColor Yellow
Write-Host "Check logs anytime with: docker compose logs -f" -ForegroundColor Gray
