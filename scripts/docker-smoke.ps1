# Apres : docker compose up -d (depuis la racine du depot)
# Verifie HTTP 200 sur Eureka, Config, Gateway, Front, et endpoints actuator ou /health selon le service.
$ErrorActionPreference = "Stop"
$base = "http://127.0.0.1"

function Test-Url {
    param([string]$Uri, [string]$Label)
    try {
        $r = Invoke-WebRequest -Uri $Uri -UseBasicParsing -TimeoutSec 30
        if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 400) {
            Write-Host "OK  $Label  ($($r.StatusCode))" -ForegroundColor Green
        } else {
            Write-Host "FAIL $Label  ($($r.StatusCode))" -ForegroundColor Red
        }
    } catch {
        Write-Host "FAIL $Label  $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host "=== Smoke HTTP (meme ports que start-all.ps1) ===" -ForegroundColor Cyan
Test-Url "$base:8761/" "Eureka dashboard"
Test-Url "$base:8889/actuator/health" "Config Server actuator"
Test-Url "$base:8888/actuator/health" "Gateway actuator"
Test-Url "$base:8081/actuator/health" "TICKETSIT actuator"
Test-Url "$base:8082/actuator/health" "Users-Teams actuator"
Test-Url "$base:8084/actuator/health" "SLA actuator"
Test-Url "$base:8085/actuator/health" "MS5 actuator"
Test-Url "$base:8086/actuator/health" "Contrat-client actuator"
Test-Url "$base:8090/health" "tiknotif health"
Test-Url "$base:3000/" "Front Next.js"
Test-Url "$base:8180/" "Keycloak"

Write-Host "`nEureka (inscriptions) : $base:8761/" -ForegroundColor DarkGray
