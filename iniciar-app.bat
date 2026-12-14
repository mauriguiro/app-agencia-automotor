@echo off
title AutoControl - Agencia Automotor
cd /d "%~dp0"
echo Iniciando servidor local de AutoControl...
start "" http://localhost:3001
node server/index.js
pause
