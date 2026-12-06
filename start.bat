@echo off
setlocal
title BraveSpace AI - Interactive Defense Rehearsal
cls

echo ====================================================================
echo       BraveSpace AI - Interactive Defense Walkthrough Edition
echo            (Lordjay ^| Christian ^| Kylle ^| Ryan ^| Full Team)
echo ====================================================================
echo.

rem Free up ports 8001 and 5174 if currently occupied
for /f "tokens=5" %%p in ('netstat -aon ^| findstr /r ":8001.*LISTENING :5174.*LISTENING"') do taskkill /f /pid %%p >nul 2>&1

echo [1/2] Starting FastAPI Backend on http://127.0.0.1:8001 ...
start "BraveSpace Rehearsal - Backend" cmd /k "cd /d "%~dp0backend" && py run.py"

ping 127.0.0.1 -n 3 >nul

echo [2/2] Starting Vite Frontend on http://localhost:5174 ...
start "BraveSpace Rehearsal - Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo.
echo ====================================================================
echo  Portal URL : http://localhost:5174
echo  API Docs   : http://127.0.0.1:8001/docs
echo ====================================================================
echo.

ping 127.0.0.1 -n 3 >nul
start http://localhost:5174
pause
