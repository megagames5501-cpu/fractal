@echo off
setlocal
cd /d "%~dp0"

echo Iniciando servidor local em http://localhost:8000
echo Pressione CTRL+C para parar.
py -m http.server 8000

endlocal
