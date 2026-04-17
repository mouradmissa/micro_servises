# Arrete les ecouteurs sur les ports de la stack, puis relance start-all.ps1.
# Usage : powershell -ExecutionPolicy Bypass -File .\scripts\restart-all.ps1

$ErrorActionPreference = "Continue"

function Stop-ListenerOnPort {
    param([int]$Port)
    $seen = @{}
    try {
        Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | ForEach-Object {
            $procId = $_.OwningProcess
            if ($null -eq $procId -or $seen.ContainsKey($procId)) { return }
            $seen[$procId] = $true
            try {
                $p = Get-Process -Id $procId -ErrorAction Stop
                Write-Host "  Port $Port : arret PID $procId ($($p.ProcessName))" -ForegroundColor Yellow
                Stop-Process -Id $procId -Force -ErrorAction Stop
            } catch {
                Write-Host "  Port $Port : impossible d'arreter PID $procId : $_" -ForegroundColor Red
            }
        }
    } catch {
        Write-Host "  Port $Port : Get-NetTCPConnection a echoue : $_" -ForegroundColor DarkYellow
    }
}

Write-Host "=== Arret des services sur les ports (Front -> Eureka) ===" -ForegroundColor Cyan
$ports = @(3000, 8888, 8086, 8085, 8084, 8082, 8081, 8090, 8889, 8761)
foreach ($port in $ports) {
    Stop-ListenerOnPort -Port $port
}

Start-Sleep -Seconds 3
Write-Host ""
Write-Host "=== Demarrage de la stack (scripts\start-all.ps1) ===" -ForegroundColor Cyan
$startAll = Join-Path $PSScriptRoot "start-all.ps1"
& powershell -ExecutionPolicy Bypass -File $startAll
