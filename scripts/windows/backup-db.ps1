<#
.SYNOPSIS
  ENTERPRISE LTD. ERP Suite — Automated Daily PostgreSQL Backup Script (Windows)
.DESCRIPTION
  Dumps the PostgreSQL database from the running Docker container into .\backups\
  and automatically retains the latest 30 backups.
#>

$ErrorActionPreference = "Stop"

$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$BackupDir = Join-Path $RepoRoot "backups"
if (-not (Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir | Out-Null
}

$Timestamp = Get-Date -Format "yyyy-MM-dd_HHmm"
$OutFile = Join-Path $BackupDir "enterprise_erp_$Timestamp.sql"

Write-Host "[INFO] Backing up PostgreSQL database to $OutFile ..." -ForegroundColor Cyan
docker exec enterprise-erp-postgres pg_dump -U erp_admin enterprise_erp | Out-File -FilePath $OutFile -Encoding UTF8

# Retain only the latest 30 backup files
Get-ChildItem -Path $BackupDir -Filter "enterprise_erp_*.sql" |
    Sort-Object LastWriteTime -Descending |
    Select-Object -Skip 30 |
    Remove-Item -Force -ErrorAction SilentlyContinue

Write-Host "[OK] Backup complete: $OutFile" -ForegroundColor Green
