@echo off
title Fabio Cabeleireiro - servidor local
cd /d "%~dp0"

rem Abre o navegador depois de 2 segundos, enquanto o servidor sobe
start "" /min powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:8000'"

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0servidor.ps1"
if errorlevel 1 pause
