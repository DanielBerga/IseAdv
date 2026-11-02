@echo off
cd /d "%~dp0"
node ops\build-panel.mjs
if errorlevel 1 (
  echo Nao foi possivel preparar o painel. Confira Node 24 e npm ci na pasta do projeto.
  pause
  exit /b 1
)
start "" "%~dp0artifacts\operator\ISEKAI-Painel.exe" "%~dp0."
