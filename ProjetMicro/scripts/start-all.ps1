# Demarre la stack microservices (Eureka -> Config -> services -> optionnel Front).
# Prerequis : Java/Maven (mvnw), Keycloak sur 8180 pour les appels JWT via la gateway.
# Usage : .\scripts\start-all.ps1   ou   powershell -ExecutionPolicy Bypass -File .\scripts\start-all.ps1

$ErrorActionPreference = "Stop"
$projetMicro = Split-Path -Parent $PSScriptRoot
$repoRoot = Split-Path -Parent $projetMicro

function Wait-Port {
    param([int]$Port, [string]$Label = "port", [int]$TimeoutSec = 180)
    $deadline = (Get-Date).AddSeconds($TimeoutSec)
    Write-Host "Attente $Label (localhost:$Port)..."
    while ((Get-Date) -lt $deadline) {
        $r = Test-NetConnection -ComputerName 127.0.0.1 -Port $Port -WarningAction SilentlyContinue 2>$null
        if ($r.TcpTestSucceeded) {
            Write-Host "OK $Label"
            return
        }
        Start-Sleep -Seconds 2
    }
    throw "Timeout: $Label (port $Port) non disponible."
}

function Start-ServiceWindow {
    param([string]$Title, [string]$WorkingDirectory)
    $cmd = "Set-Location -LiteralPath '$WorkingDirectory'; .\mvnw.cmd -q spring-boot:run"
    Start-Process powershell -ArgumentList @("-NoExit", "-Command", $cmd) -WindowStyle Normal
}

$eurekaDir = Join-Path $projetMicro "SerEureka"
$configDir = Join-Path $projetMicro "config-server"
$ticketsDir = Join-Path $projetMicro "ticketsIT"
$gatewayDir = Join-Path $projetMicro "gateway-service"
$usersDir = Join-Path $repoRoot "projetMicroteamuser\user_tems"
$frontDir = Join-Path $projetMicro "Front"

foreach ($d in @($eurekaDir, $configDir, $ticketsDir, $gatewayDir, $usersDir)) {
    if (-not (Test-Path $d)) { throw "Dossier introuvable: $d" }
}

Write-Host "=== 1/5 Eureka (8761) ===" -ForegroundColor Cyan
Start-ServiceWindow "Eureka-SerEureka" $eurekaDir
Wait-Port -Port 8761 -Label "Eureka"

Write-Host "=== 2/5 Config Server (8889) ===" -ForegroundColor Cyan
Start-ServiceWindow "Config-Server" $configDir
Wait-Port -Port 8889 -Label "Config Server"

Write-Host "=== 3/5 Microservices (8081, 8082) + Gateway (8888) ===" -ForegroundColor Cyan
Start-ServiceWindow "TICKETSIT" $ticketsDir
Start-ServiceWindow "USERS-TEAMS-SERVICE" $usersDir
Start-ServiceWindow "Gateway" $gatewayDir

Wait-Port -Port 8081 -Label "TICKETSIT"
Wait-Port -Port 8082 -Label "USERS-TEAMS-SERVICE"
Wait-Port -Port 8888 -Label "Gateway"

Write-Host ""
Write-Host "Stack demarree." -ForegroundColor Green
Write-Host "  Eureka   http://localhost:8761"
Write-Host "  Config   http://localhost:8889"
Write-Host "  Tickets  http://localhost:8081/tickets"
Write-Host "  Users    http://localhost:8082/users"
Write-Host "  Gateway  http://localhost:8888  (routes /tickets, /users, /teams et /api/tickets, ...)"
Write-Host ""
Write-Host "Front (manuel) : cd Front ; npm run dev   -> http://localhost:3000"
Write-Host "Keycloak doit tourner sur 8180 pour les tokens JWT."
Write-Host ""
