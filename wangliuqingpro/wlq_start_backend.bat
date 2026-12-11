@echo off
REM Author: wlq | Student ID: 24002120127
REM Date: 2026-11-20 | Model: GLM-5.3-Flash
REM NOTE: This bat MUST stay pure ASCII. Chinese comments here would break
REM       cmd parsing (UTF-8 bytes desync cmd after chcp 65001), which made
REM       the window flash and close instantly.
REM Purpose: start backend. %~dp0 = folder of this bat, so double-click works
REM          regardless of current working directory.

REM Switch console to UTF-8 so Chinese logs from app.js are not garbled
chcp 65001 >nul

REM Go to backend dir (next to project root where this bat lives)
cd /d "%~dp0backend"

REM Find node.exe: use PATH first, fall back to known install locations
set "wlq_NODE=node"
where node >nul 2>nul
if errorlevel 1 (
  if exist "%USERPROFILE%\.local\share\nodejs-v22\node.exe" (
    set "wlq_NODE=%USERPROFILE%\.local\share\nodejs-v22\node.exe"
  ) else if exist "C:\Program Files\nodejs\node.exe" (
    set "wlq_NODE=C:\Program Files\nodejs\node.exe"
  ) else (
    echo [ERROR] node.exe not found. Install Node.js or add it to PATH.
    pause
    exit /b 1
  )
)

echo [wlq] Starting backend with node: %wlq_NODE%
echo [wlq] After start, open http://localhost:8127  (Ctrl+C to stop)

REM Same as package.json script: "start": "node app.js"
"%wlq_NODE%" app.js

REM Keep window open on error so the message can be read
pause
