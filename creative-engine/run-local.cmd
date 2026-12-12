@echo off
cd /d "%~dp0"
node local.mjs
exit /b %errorlevel%
