# Stack: Eureka 8761 -> Config 8085 -> Gateway 8888 (ProjetMicro, unique) -> user_tems 8082 -> Next 3000
# La gateway locale a ete supprimee : une seule gateway dans ../ProjetMicro/gateway-service (tickets + users + teams).
# Prereq: Keycloak on 8180 (kc.bat start-dev --http-port=8180)
# Usage: .\start-all.ps1
#        .\start-all.ps1 -JavaHome "C:\Program Files\Java\jdk-17"
#        .\start-all.ps1 -NoKillPorts   # skip freeing ports

param(
    [string]$JavaHome = $env:JAVA_HOME,
    [switch]$NoKillPorts
)

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$repoRoot = Split-Path $root -Parent
$sharedGatewayDir = Join-Path $repoRoot "ProjetMicro\gateway-service"

if (-not $JavaHome -or -not (Test-Path $JavaHome)) {
    Write-Host "JAVA_HOME missing or invalid. Example:" -ForegroundColor Yellow
    Write-Host '  .\start-all.ps1 -JavaHome "C:\Program Files\Java\jdk-17"' -ForegroundColor Yellow
    exit 1
}

if (-not (Test-Path $sharedGatewayDir)) {
    Write-Host "Gateway introuvable: $sharedGatewayDir" -ForegroundColor Red
    Write-Host "Placez ce dossier a cote de ProjetMicro (meme parent que projetMicroteamuser) ou lancez ProjetMicro\scripts\start-all.ps1" -ForegroundColor Yellow
    exit 1
}

function Stop-ListenersOnPorts {
    param([int[]]$Ports)
    foreach ($port in $Ports) {
        $conns = @(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
        $seen = @{}
        foreach ($c in $conns) {
            $owningId = $c.OwningProcess
            if ($seen.ContainsKey($owningId)) { continue }
            $seen[$owningId] = $true
            $proc = Get-Process -Id $owningId -ErrorAction SilentlyContinue
            $name = if ($proc) { $proc.ProcessName } else { "?" }
            Write-Host "  Port $port : stop PID $owningId ($name)" -ForegroundColor DarkYellow
            Stop-Process -Id $owningId -Force -ErrorAction SilentlyContinue
        }
    }
    Start-Sleep -Seconds 2
}

$env:JAVA_HOME = $JavaHome
Write-Host "JAVA_HOME=$JavaHome" -ForegroundColor Cyan
Write-Host "Need Keycloak: http://localhost:8180" -ForegroundColor Cyan
Write-Host ""

if (-not $NoKillPorts) {
    Write-Host "Freeing ports 8761, 8085, 8888, 8082, 3000 (old stack)..." -ForegroundColor Yellow
    Stop-ListenersOnPorts -Ports @(8761, 8085, 8888, 8082, 3000)
    Write-Host ""
}

function Start-SpringInNewWindow {
    param([string]$Dir)
    $cmd = "`$env:JAVA_HOME='$JavaHome'; Set-Location -LiteralPath '$Dir'; .\mvnw.cmd spring-boot:run"
    Start-Process powershell -ArgumentList "-NoExit", "-Command", $cmd -WorkingDirectory $Dir
}

Write-Host "1/5 Eureka (8761)..." -ForegroundColor Green
Start-SpringInNewWindow -Dir (Join-Path $root "SerEureka")
Start-Sleep -Seconds 18

Write-Host "2/5 Config Server (8085)..." -ForegroundColor Green
Start-SpringInNewWindow -Dir (Join-Path $root "config-server")
Start-Sleep -Seconds 12

Write-Host "3/5 Gateway (8888) — ProjetMicro (unique)..." -ForegroundColor Green
Start-SpringInNewWindow -Dir $sharedGatewayDir
Start-Sleep -Seconds 12

Write-Host "4/5 Users-Teams (8082)..." -ForegroundColor Green
Start-SpringInNewWindow -Dir (Join-Path $root "user_tems")
Start-Sleep -Seconds 15

Write-Host "5/5 Next.js (3000)..." -ForegroundColor Green
$front = Join-Path $root "user-teams-front"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location -LiteralPath '$front'; npm run dev -- -p 3000" -WorkingDirectory $front

Write-Host ""
Write-Host "Open http://localhost:3000 (see user-teams-front/.env.local for Keycloak)" -ForegroundColor Cyan
Write-Host "Config Server: http://localhost:8085/users-teams-service/default" -ForegroundColor Cyan
Write-Host "Welcome test:  http://localhost:8082/users/welcome" -ForegroundColor Cyan
