@echo off
title Liberar porta 8000 no firewall

net session >nul 2>&1
if %errorlevel% neq 0 (
  echo Solicitando permissao de administrador...
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)

echo.
echo Criando regra de entrada para a porta 8000 (TCP)...
netsh advfirewall firewall delete rule name="Fabio Cabeleireiro 8000" >nul 2>&1
netsh advfirewall firewall add rule name="Fabio Cabeleireiro 8000" dir=in action=allow protocol=TCP localport=8000 profile=any

if %errorlevel% equ 0 (
  echo.
  echo Regra criada com sucesso.
  echo O celular ja pode abrir: http://192.168.1.2:8000
  echo.
  echo Para remover depois:
  echo   netsh advfirewall firewall delete rule name="Fabio Cabeleireiro 8000"
) else (
  echo.
  echo Nao foi possivel criar a regra.
)

echo.
pause
