@echo off
cd /d "%~dp0"
node ops\play-local.mjs
if errorlevel 1 pause
