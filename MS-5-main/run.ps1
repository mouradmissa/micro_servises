param(
    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]] $MavenArgs
)
# Démarre MS5 depuis la racine du projet (secrets file:./ toujours résolu).
Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
& "$PSScriptRoot\mvnw.cmd" @MavenArgs spring-boot:run
