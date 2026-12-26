<#
.SYNOPSIS
  ENTERPRISE LTD. ERP Suite — One-Command Update Script (Windows)
.DESCRIPTION
  Pulls latest changes from GitHub main branch and rebuilds/restarts containers cleanly.
#>

$ErrorActionPreference = "Stop"

$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
Set-Location $RepoRoot

Write-Host "[INFO] Pulling latest updates from GitHub (main)..." -ForegroundColor Cyan
git pull origin main

Write-Host "[INFO] Rebuilding and restarting ERP containers..." -ForegroundColor Cyan
docker compose up -d --build

Write-Host "[OK] ENTERPRISE LTD. ERP Suite updated and running on port 8080." -ForegroundColor Green
