# Запуск dev-сервера (Node.js не нужен в PATH)
$nodeDir = "C:\Program Files\nodejs"
if (Test-Path "$nodeDir\npm.cmd") {
    $env:Path = "$nodeDir;" + $env:Path
} else {
    Write-Error "Node.js не найден. Установите с https://nodejs.org/"
    exit 1
}

Set-Location $PSScriptRoot
npm run dev
