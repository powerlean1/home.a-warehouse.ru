$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

if (-not (Test-Path "$root\.env")) {
    Write-Host "Create .env from .env.example and set DEPLOY_SSH_PASSWORD + API_DATABASE_URL"
    exit 1
}

Push-Location $PSScriptRoot
if (-not (Test-Path "node_modules\ssh2")) {
    npm install --omit=dev
}
node timeweb-api-setup.mjs
Pop-Location
