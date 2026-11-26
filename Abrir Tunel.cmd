@echo off
cd /d "%~dp0"
node scripts\tunnel-local.mjs
if errorlevel 1 pause
