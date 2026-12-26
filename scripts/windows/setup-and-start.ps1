<#
.SYNOPSIS
  ENTERPRISE LTD. ERP Suite — Windows PC Local Server Setup & Startup Script
.DESCRIPTION
  Verifies Docker, auto-resolves port 8080 conflicts (e.g., if an older app is already on 8080),
  generates .env with a secure random JWT_SECRET if missing, opens Windows Firewall for Office LAN,
  starts all containers, and prints the exact local + LAN access URLs.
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

# Helper to test if a local TCP port is currently occupied
function Test-PortInUse([int]$Port) {
    $conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    return ($null -ne $conn)
}

# 2. Pick a free NGINX port (prefers 8090 if 8080 is already occupied by another app)
$OurNginxRunning = (docker ps --filter "name=enterprise-erp-nginx" --format "{{.Names}}" 2>$null) -eq "enterprise-erp-nginx"
$TargetPort = 8080
if ((-not $OurNginxRunning) -and (Test-PortInUse 8080)) {
    Write-Host "[WARN] Port 8080 is already in use by another app on this Windows PC." -ForegroundColor Yellow
    foreach ($candidate in @(8090, 8091, 8092, 8888, 9080)) {
        if (-not (Test-PortInUse $candidate)) {
            $TargetPort = $candidate
            break
        }
    }
    Write-Host "[OK] Auto-selected free port $TargetPort for ENTERPRISE LTD. ERP Suite (34 Modules)." -ForegroundColor Green
}

# 3. Create or update .env with strong random JWT_SECRET and chosen NGINX_PORT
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
NGINX_PORT=$TargetPort

JWT_SECRET=$JwtSecret
JWT_EXPIRES_IN=12h
DEFAULT_FX_USD_BDT=120.00
VITE_API_BASE_URL=/api/v1
"@
    Set-Content -Path $EnvFile -Value $EnvContent -Encoding UTF8
    Write-Host "[OK] Created .env with a secure 64-char random JWT_SECRET (NGINX_PORT=$TargetPort)." -ForegroundColor Green
} else {
    $ExistingEnv = Get-Content -Path $EnvFile -Raw
    if ($ExistingEnv -match "NGINX_PORT=\d+") {
        if ($TargetPort -ne 8080) {
            $ExistingEnv = $ExistingEnv -replace "NGINX_PORT=\d+", "NGINX_PORT=$TargetPort"
            Set-Content -Path $EnvFile -Value $ExistingEnv -Encoding UTF8
        } else {
            $TargetPort = [int]([regex]::Match($ExistingEnv, "NGINX_PORT=(\d+)").Groups[1].Value)
        }
    }
    Write-Host "[OK] Using .env configuration (NGINX_PORT=$TargetPort)." -ForegroundColor Green
}

# 4. Allow LAN access on chosen TCP Port via Windows Firewall (when running as Admin)
$IsAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if ($IsAdmin) {
    $RuleName = "Enterprise ERP Suite (HTTP $TargetPort)"
    if (-not (Get-NetFirewallRule -DisplayName $RuleName -ErrorAction SilentlyContinue)) {
        New-NetFirewallRule -DisplayName $RuleName -Direction Inbound -Protocol TCP -LocalPort $TargetPort -Action Allow | Out-Null
        Write-Host "[OK] Windows Firewall rule added for TCP Port $TargetPort (Office LAN)." -ForegroundColor Green
    } else {
        Write-Host "[OK] Windows Firewall rule for TCP Port $TargetPort already exists." -ForegroundColor Green
    }
} else {
    Write-Host "[NOTE] Run PowerShell as Administrator once to auto-open Firewall Port $TargetPort for LAN devices." -ForegroundColor Yellow
}

# 5. Launch Docker Compose stack (PostgreSQL 16 + API + Web + Nginx)
Write-Host "[INFO] Starting PostgreSQL 16, API, Web, and Nginx containers..." -ForegroundColor Cyan
docker compose up -d

# 6. Detect Windows PC LAN IPv4 address
$LanIp = (Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" -and $_.PrefixOrigin -ne "WellKnown" } |
    Select-Object -First 1 -ExpandProperty IPAddress)

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Green
Write-Host " ENTERPRISE LTD. ERP Suite (34 Modules) is RUNNING!" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host " This PC URL   : http://127.0.0.1:$TargetPort" -ForegroundColor White
if ($LanIp) {
    Write-Host " Office LAN URL: http://$LanIp`:$TargetPort  (Open on POS / Phones / Staff PCs)" -ForegroundColor Cyan
}
Write-Host " Direct Web URL: http://127.0.0.1:5173" -ForegroundColor Gray
Write-Host " API Health    : http://127.0.0.1:$TargetPort/api/v1/health" -ForegroundColor White
Write-Host ""
Write-Host "Tip: First boot may take 30-60 seconds while npm installs dependencies inside containers." -ForegroundColor Yellow
Write-Host "Check logs anytime with: docker compose logs -f" -ForegroundColor Gray
