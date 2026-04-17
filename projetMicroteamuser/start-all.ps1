# Delegue vers scripts/start-all.ps1 a la racine du depot.
$ErrorActionPreference = "Stop"
$repoRoot = Split-Path $PSScriptRoot -Parent
$startAll = Join-Path $repoRoot "scripts\start-all.ps1"
if (-not (Test-Path $startAll)) {
    throw "Introuvable: $startAll"
}
Write-Host "Lancement via: $startAll" -ForegroundColor Cyan
& powershell -ExecutionPolicy Bypass -File $startAll
