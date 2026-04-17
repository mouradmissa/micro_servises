# Arrete les ports puis relance la stack.
$ErrorActionPreference = "Stop"
$s = Join-Path $PSScriptRoot "scripts\restart-all.ps1"
if (-not (Test-Path $s)) { throw "Introuvable: $s" }
& powershell -ExecutionPolicy Bypass -File $s
