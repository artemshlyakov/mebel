@echo off
setlocal
cd /d "%~dp0"
set "NODE_ENV=development"
set "PORT=3210"
set "ADMIN_PASSWORD="
set "DATA_DIR="
set "NODE_EXE=node"
where node.exe >nul 2>nul
if errorlevel 1 set "NODE_EXE=%ProgramFiles%\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1201-1055-0_26.1201.1055.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe"
"%NODE_EXE%" -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" >nul 2>nul
if errorlevel 1 (
 echo Please install Node.js 24 or newer from https://nodejs.org/
 pause
 exit /b 1
)
echo Opening this copy of the shop after the local server is ready...
"%NODE_EXE%" launch.mjs
if errorlevel 1 pause
