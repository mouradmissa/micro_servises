# Place chaque service a la racine connection_mss (git mv). Fermez Cursor/IDE et arretez Java/Node avant.
# Usage : powershell -ExecutionPolicy Bypass -File .\migrate-layout.ps1

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

function Do-Mv([string]$src, [string]$dst) {
    if (-not (Test-Path $src)) {
        Write-Host "SKIP absent: $src" -ForegroundColor DarkGray
        return
    }
    if (Test-Path $dst) {
        Write-Host "SKIP (cible existe): $dst — fusionnez a la main si besoin" -ForegroundColor Yellow
        return
    }
    Write-Host "git mv $src $dst" -ForegroundColor Cyan
    git mv $src $dst
}

Do-Mv "ProjetMicro/SerEureka" "SerEureka"
Do-Mv "ProjetMicro/config-server" "config-server"
Do-Mv "ProjetMicro/ticketsIT" "ticketsIT"
Do-Mv "ProjetMicro/gateway-service" "gateway-service"
Do-Mv "ProjetMicro/Front" "Front"
Do-Mv "projetMicroteamuser/user_tems" "user_tems"

# scripts : preferer la version sous scripts/ a la racine ; supprimer l'ancien dossier si vide
if ((Test-Path "ProjetMicro/scripts") -and (Test-Path "scripts")) {
    Write-Host "Suppression git de ProjetMicro/scripts (scripts/ racine deja present)" -ForegroundColor Yellow
    git rm -r --cached "ProjetMicro/scripts" 2>$null
    Remove-Item -Recurse -Force "ProjetMicro/scripts" -ErrorAction SilentlyContinue
} elseif (Test-Path "ProjetMicro/scripts") {
    Do-Mv "ProjetMicro/scripts" "scripts"
}

if ((Test-Path "ProjetMicro") -and -not (Get-ChildItem "ProjetMicro" -Force -ErrorAction SilentlyContinue)) {
    Remove-Item "ProjetMicro" -Recurse -Force -ErrorAction SilentlyContinue
    git rm -r --cached "ProjetMicro" 2>$null
}

Write-Host "Termine. git status" -ForegroundColor Green
git status --short
