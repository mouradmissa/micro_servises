# Stack a la racine connection_mss : SerEureka, config-server, ticketsIT, user_tems, MS3 (SLA), contrat_client, MS-5-main, gateway-service, tiknotif (Node), Front.
# Si une migration depuis ProjetMicro/ est en cours, les chemins legacy sont essayes automatiquement.
# Prerequis : JDK 17, Keycloak 8180, MongoDB 27017 (MS5), MySQL 3306 (contrat_client / ms4_db).

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot

function Resolve-ModuleDir {
    param([string]$PrimaryRelative, [string]$LegacyRelative = "")
    $direct = Join-Path $repoRoot $PrimaryRelative
    if (Test-Path $direct) { return (Resolve-Path $direct).Path }
    if ($LegacyRelative -ne "") {
        $leg = Join-Path $repoRoot $LegacyRelative
        if (Test-Path $leg) { return (Resolve-Path $leg).Path }
    }
    throw "Dossier introuvable: $PrimaryRelative. Executez migrate-layout.ps1 ou placez le module a la racine du depot."
}

$eurekaDir   = Resolve-ModuleDir "SerEureka"                "ProjetMicro\SerEureka"
$configDir   = Resolve-ModuleDir "config-server"            "ProjetMicro\config-server"
$ticketsDir  = Resolve-ModuleDir "ticketsIT"                "ProjetMicro\ticketsIT"
$gatewayDir  = Resolve-ModuleDir "gateway-service"         "ProjetMicro\gateway-service"
$usersDir    = Resolve-ModuleDir "user_tems"                "projetMicroteamuser\user_tems"
$ms5Dir      = Resolve-ModuleDir "MS-5-main"              ""
$ms3Dir      = Resolve-ModuleDir "MS3\MS3"                 ""
$contratDir  = Resolve-ModuleDir "contrat_client"          ""
$frontDir    = Resolve-ModuleDir "Front"                    "ProjetMicro\Front"
$tiknotifDir = Join-Path $repoRoot "tiknotif"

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

function Test-PortOpen {
    param([int]$Port, [int]$TimeoutMs = 500)
    try {
        $c = New-Object System.Net.Sockets.TcpClient
        $ia = [System.Net.IPAddress]::Parse("127.0.0.1")
        $ar = $c.BeginConnect($ia, $Port, $null, $null)
        if (-not $ar.AsyncWaitHandle.WaitOne($TimeoutMs)) { $c.Close(); return $false }
        $ok = $c.Connected
        $c.Close()
        return $ok
    } catch {
        return $false
    }
}

$mysqlUp = Test-PortOpen -Port 3306
if (-not $mysqlUp) {
    Write-Host "MySQL (localhost:3306) indisponible : contrat_client sera ignore (routes /contrats /clients en 502 tant que MySQL n'est pas demarre)." -ForegroundColor Yellow
}

function Start-ServiceWindow {
    param([string]$WorkingDirectory)
    $cmd = "Set-Location -LiteralPath '$WorkingDirectory'; .\mvnw.cmd -q spring-boot:run"
    Start-Process powershell -ArgumentList @("-NoExit", "-Command", $cmd) -WindowStyle Normal
}

function Start-FrontWindow {
    param([string]$WorkingDirectory)
    $cmd = "Set-Location -LiteralPath '$WorkingDirectory'; npm run dev"
    Start-Process powershell -ArgumentList @("-NoExit", "-Command", $cmd) -WindowStyle Normal
}

function Start-TiknotifWindow {
    param([string]$WorkingDirectory)
    # Port 8090 ; Eureka = SerEureka :8761. dotenv ne redefinit pas les variables deja presentes.
    $cmd = "Set-Location -LiteralPath '$WorkingDirectory'; `$env:PORT='8090'; `$env:EUREKA_ENABLED='true'; `$env:EUREKA_SERVICE_URL='http://localhost:8761/eureka/'; `$env:EUREKA_APP_NAME='TIKNOTIF-SERVICE'; `$env:EUREKA_IP='127.0.0.1'; `$env:EUREKA_HOSTNAME='127.0.0.1'; npm start"
    Start-Process powershell -ArgumentList @("-NoExit", "-Command", $cmd) -WindowStyle Normal
}

Write-Host "Racine depot: $repoRoot" -ForegroundColor DarkGray

Write-Host "=== 1/8 Eureka (8761) ===" -ForegroundColor Cyan
Start-ServiceWindow $eurekaDir
Wait-Port -Port 8761 -Label "Eureka"

Write-Host "=== 2/8 Config Server (8889) ===" -ForegroundColor Cyan
Start-ServiceWindow $configDir
Wait-Port -Port 8889 -Label "Config Server"

Write-Host "=== 3/8 Microservices en parallele + Gateway + tiknotif ===" -ForegroundColor Cyan
Write-Host "    Ports: tickets 8081, users 8082, SLA 8084, contrat 8086, MS5 8085, gateway 8888, tiknotif 8090" -ForegroundColor DarkGray
Start-ServiceWindow $ticketsDir
Start-ServiceWindow $usersDir
Start-ServiceWindow $ms3Dir
if ($mysqlUp) { Start-ServiceWindow $contratDir }
Start-ServiceWindow $ms5Dir
Start-ServiceWindow $gatewayDir
if (Test-Path -LiteralPath $tiknotifDir) {
    if (-not (Test-Path (Join-Path $tiknotifDir "node_modules"))) {
        Write-Host "npm install dans tiknotif..." -ForegroundColor Yellow
        Push-Location $tiknotifDir
        npm install
        if ($LASTEXITCODE -ne 0) { Pop-Location; throw "npm install a echoue dans tiknotif." }
        Pop-Location
    }
    Start-TiknotifWindow $tiknotifDir
} else {
    Write-Host "Dossier tiknotif absent, notifications email non demarrees." -ForegroundColor DarkYellow
}

Wait-Port -Port 8081 -Label "TICKETSIT"
Wait-Port -Port 8082 -Label "USERS-TEAMS-SERVICE"
Wait-Port -Port 8084 -Label "SLA (MS3)"
Wait-Port -Port 8085 -Label "MS5-KNOWLEDGE-BASE"
if ($mysqlUp) { Wait-Port -Port 8086 -Label "CONTRAT-CLIENT" }
Wait-Port -Port 8888 -Label "Gateway"
if (Test-Path -LiteralPath $tiknotifDir) {
    Wait-Port -Port 8090 -Label "tiknotif (notifications)"
}

Write-Host "=== 4/8 Front Next.js (3000) proxy /api -> gateway 8888 ===" -ForegroundColor Cyan
# Workspace npm : package.json a la racine du depot + Front/ (voir README)
if (-not (Test-Path (Join-Path $repoRoot "node_modules"))) {
    Write-Host "npm install a la racine du depot (workspace Front + Tailwind)..." -ForegroundColor Yellow
    Push-Location $repoRoot
    npm install
    if ($LASTEXITCODE -ne 0) { Pop-Location; throw "npm install a echoue a la racine du depot." }
    Pop-Location
}
Start-FrontWindow $frontDir
Wait-Port -Port 3000 -Label "Front Next.js"

Write-Host ""
Write-Host "Stack demarree." -ForegroundColor Green
Write-Host "  Eureka   http://localhost:8761"
Write-Host "  Config   http://localhost:8889"
Write-Host "  Tickets  http://localhost:8081/tickets"
Write-Host "  Users    http://localhost:8082/users"
Write-Host "  SLA      http://localhost:8084 (MS3)"
if ($mysqlUp) {
    Write-Host "  Contrats http://localhost:8086/contrats (contrat_client)"
} else {
    Write-Host "  Contrats (non demarre : demarrer MySQL puis relancer ou demarrer contrat_client a la main)"
}
Write-Host "  Articles http://localhost:8085/articles (MS5)"
Write-Host "  Gateway  http://localhost:8888"
Write-Host "  tiknotif http://localhost:8090/health (emails assignation)"
Write-Host "  Front    http://localhost:3000"
Write-Host ""
Write-Host "Keycloak 8180 (demarrage separe : kc.bat start-dev --http-port=8180), MongoDB 27017 (MS5), MySQL (contrat_client)."
Write-Host ""
