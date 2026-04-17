# Lance toute la stack (scripts a la racine du depot).
$ErrorActionPreference = "Stop"
$s = Join-Path $PSScriptRoot "scripts\start-all.ps1"
if (-not (Test-Path $s)) { throw "Introuvable: $s" }
& powershell -ExecutionPolicy Bypass -File $s
