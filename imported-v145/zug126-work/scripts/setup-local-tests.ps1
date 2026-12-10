$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node.js 22.x fehlt.' }
if (-not (Get-Command python -ErrorAction SilentlyContinue)) { throw 'Python 3.12+ fehlt.' }
python -m venv .venv
& .\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements-test.txt
python -m playwright install chromium firefox webkit
npm install --package-lock-only --ignore-scripts
Write-Host 'Setup abgeschlossen. Danach: npm run test:local'
