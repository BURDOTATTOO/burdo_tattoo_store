@echo off
cd /d "%~dp0"
call npm install --no-audit --no-fund
if errorlevel 1 exit /b 1
node verify-assets.mjs
if errorlevel 1 exit /b 1
node hybrid.mjs
