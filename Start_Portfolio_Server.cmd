@echo off
cd /d "%~dp0"
if not exist "%~dp0portfolio-secrets.local.json" (
  echo Encrypted secrets not found. Launching setup first...
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Set-Portfolio-Secrets.ps1"
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0run-node-server.ps1"
pause
