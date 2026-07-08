$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

if (-not (Test-Path "$root\dist\index.html")) {
    Write-Host "Building project..."
    Push-Location $root
    npm run build
    Pop-Location
}

Push-Location $PSScriptRoot
if (-not (Test-Path "node_modules\ssh2")) {
    npm install --omit=dev
}
node remote-setup.mjs
Pop-Location
