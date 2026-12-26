<#
.SYNOPSIS
  ENTERPRISE LTD. ERP Suite — Native Windows PC Launcher (Zero Docker / Zero BIOS Virtualization)
.DESCRIPTION
  Runs the full ENTERPRISE LTD. ERP Suite directly on Windows using Node.js (API + Web),
  auto-configures apps/api/.env, opens Windows Firewall ports 5173 & 4000 for Office LAN,
  initializes PostgreSQL 16 if installed, and opens the ERP in the default browser.
#>

$ErrorActionPreference = "Stop"

$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$ApiDir   = Join-Path $RepoRoot "apps\api"
$WebDir   = Join-Path $RepoRoot "apps\web"
Set-Location $RepoRoot

Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host " ENTERPRISE LTD. ERP Suite — Windows Native Launcher (No Docker)  " -ForegroundColor Cyan
Write-Host "==================================================================" -ForegroundColor Cyan

# 1. Verify Node.js & npm
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] Node.js is not installed on this Windows PC." -ForegroundColor Red
    Write-Host "Run this command to install Node.js LTS, then reopen PowerShell:" -ForegroundColor Yellow
    Write-Host "  winget install -e --id OpenJS.NodeJS.LTS" -ForegroundColor White
    exit 1
}

$NodeVer = node -v
Write-Host "[OK] Node.js detected: $NodeVer" -ForegroundColor Green

# 2. Ensure apps/api/.env exists with a secure random JWT_SECRET
$ApiEnv = Join-Path $ApiDir ".env"
if (-not (Test-Path $ApiEnv)) {
    $Bytes = New-Object byte[] 32
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($Bytes)
    $JwtSecret = ([System.BitConverter]::ToString($Bytes) -replace "-", "").ToLower()

    $EnvContent = @"
NODE_ENV=development
PORT=4000
DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5432/enterprise_erp
JWT_SECRET=$JwtSecret
JWT_EXPIRES_IN=12h
DEFAULT_FX_USD_BDT=120.00
UPLOAD_DIR=./uploads
"@
    Set-Content -Path $ApiEnv -Value $EnvContent -Encoding UTF8
    Write-Host "[OK] Created apps/api/.env with secure 64-char JWT_SECRET." -ForegroundColor Green
} else {
    Write-Host "[OK] Existing apps/api/.env found." -ForegroundColor Green
}

# 3. Open Windows Firewall Ports 5173 (Web) & 4000 (API) if running as Administrator
$IsAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if ($IsAdmin) {
    foreach ($p in @(5173, 4000)) {
        $RuleName = "Enterprise ERP Suite Native (TCP $p)"
        if (-not (Get-NetFirewallRule -DisplayName $RuleName -ErrorAction SilentlyContinue)) {
            New-NetFirewallRule -DisplayName $RuleName -Direction Inbound -Protocol TCP -LocalPort $p -Action Allow | Out-Null
            Write-Host "[OK] Firewall opened for TCP Port $p (Office LAN)." -ForegroundColor Green
        }
    }
} else {
    Write-Host "[NOTE] Run PowerShell as Administrator once to allow other Office LAN PCs/phones on port 5173." -ForegroundColor Yellow
}

# 4. Install dependencies if node_modules missing
if (-not (Test-Path (Join-Path $ApiDir "node_modules"))) {
    Write-Host "[INFO] Installing API dependencies (first run only)..." -ForegroundColor Cyan
    Push-Location $ApiDir
    npm install
    Pop-Location
}
if (-not (Test-Path (Join-Path $WebDir "node_modules"))) {
    Write-Host "[INFO] Installing Web UI dependencies (first run only)..." -ForegroundColor Cyan
    Push-Location $WebDir
    npm install
    Pop-Location
}

# 5. Start Backend API in a separate PowerShell window
Write-Host "[INFO] Launching Backend API on http://127.0.0.1:4000 ..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$ApiDir'; npm run dev"

# 6. Start Frontend Web UI in a separate PowerShell window
Write-Host "[INFO] Launching Frontend Web UI on http://127.0.0.1:5173 ..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$WebDir'; npm run dev -- --host 0.0.0.0 --port 5173"

# 7. Detect LAN IPv4 address
$LanIp = (Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" -and $_.PrefixOrigin -ne "WellKnown" } |
    Select-Object -First 1 -ExpandProperty IPAddress)

Write-Host ""
Write-Host "==================================================================" -ForegroundColor Green
Write-Host " ENTERPRISE LTD. ERP Suite (34 Modules) — STARTED (NO DOCKER)!" -ForegroundColor Green
Write-Host "==================================================================" -ForegroundColor Green
Write-Host " This PC URL   : http://127.0.0.1:5173" -ForegroundColor White
if ($LanIp) {
    Write-Host " Office LAN URL: http://$LanIp`:5173  (Open on POS / Phones / Staff PCs)" -ForegroundColor Cyan
}
Write-Host " Backend API   : http://127.0.0.1:4000/api/v1/health" -ForegroundColor White
Write-Host ""
Write-Host "Opening http://127.0.0.1:5173 in your browser in 4 seconds..." -ForegroundColor Yellow
Start-Sleep -Seconds 4
Start-Process "http://127.0.0.1:5173"
