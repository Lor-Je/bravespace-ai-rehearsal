@echo off
setlocal EnableDelayedExpansion
title BraveSpace AI - Interactive Defense Rehearsal Launcher
cls

echo ====================================================================
echo       BraveSpace AI - Interactive Defense Walkthrough Edition
echo            (Lordjay ^| Christian ^| Kylle ^| Ryan ^| Full Team)
echo ====================================================================
echo.

cd /d "%~dp0"

rem --------------------------------------------------------------------
rem 1. Detect a real Python 3 installation (handles py, python, python3)
rem --------------------------------------------------------------------
set "PY_CMD="
for %%P in ("py -3" "py" "python" "python3") do (
    if not defined PY_CMD (
        %%~P -c "import sys; assert sys.version_info >= (3, 9)" >nul 2>&1
        if !errorlevel! equ 0 set "PY_CMD=%%~P"
    )
)

if not defined PY_CMD (
    echo [ERROR] Python 3.9+ was not found on this computer.
    echo.
    echo Please install Python from https://www.python.org/downloads/
    echo ^(Check "Add python.exe to PATH" during installation^), then
    echo double-click start-rehearsal.bat again.
    echo.
    pause
    exit /b 1
)

echo [OK] Found Python: %PY_CMD%

rem --------------------------------------------------------------------
rem 2. Auto-create isolated virtual environment & install requirements
rem    (Runs once on first launch; instant on every launch after!)
rem --------------------------------------------------------------------
set "VENV_DIR=%~dp0backend\.venv"
set "VENV_PY=%VENV_DIR%\Scripts\python.exe"
set "MARKER=%VENV_DIR%\.deps_installed_v1"

if not exist "%VENV_PY%" (
    echo.
    echo [1/3] First-time setup: Creating private Python environment...
    %PY_CMD% -m venv "%VENV_DIR%"
    if errorlevel 1 (
        echo [ERROR] Failed to create virtual environment.
        pause
        exit /b 1
    )
)

if not exist "%MARKER%" (
    echo.
    echo [2/3] First-time setup: Installing BraveSpace AI packages ^(~30-60s once^)...
    "%VENV_PY%" -m pip install --upgrade pip --quiet
    "%VENV_PY%" -m pip install -r "%~dp0backend\requirements.txt"
    if errorlevel 1 (
        echo.
        echo [ERROR] Package installation failed. Check your internet connection
        echo and double-click start-rehearsal.bat again.
        pause
        exit /b 1
    )
    echo ok > "%MARKER%"
    echo [OK] All dependencies installed!
) else (
    echo [OK] Dependencies already installed ^(fast start^).
)

rem --------------------------------------------------------------------
rem 3. Free port 8001 if already running & start the full web app server
rem    (Serves BOTH the built React Rehearsal App AND FastAPI Backend!)
rem --------------------------------------------------------------------
for /f "tokens=5" %%p in ('netstat -aon ^| findstr /r ":8001.*LISTENING"') do taskkill /f /pid %%p >nul 2>&1

echo.
echo [3/3] Starting BraveSpace AI Rehearsal Web App on http://127.0.0.1:8001 ...
start "BraveSpace AI Rehearsal Server (Keep Open)" cmd /k "cd /d "%~dp0backend" && "%VENV_PY%" run.py"

echo Waiting for BraveSpace AI server to become ready...
set "READY=0"
for /L %%i in (1,1,30) do (
    if "!READY!"=="0" (
        "%VENV_PY%" -c "import urllib.request; r=urllib.request.urlopen('http://127.0.0.1:8001/health', timeout=2); exit(0 if r.status==200 else 1)" >nul 2>&1
        if !errorlevel! equ 0 (
            set "READY=1"
        ) else (
            ping 127.0.0.1 -n 2 >nul
        )
    )
)

echo.
echo ====================================================================
echo   BraveSpace AI Rehearsal Web App is READY!
echo.
echo   Website URL : http://127.0.0.1:8001
echo   API Docs    : http://127.0.0.1:8001/docs
echo   Guide PDF   : BraveSpace_AI_Complete_Guide_and_Script.pdf
echo.
echo   Click your name button at the top of the page:
echo     Lordjay ^| Christian ^| Kylle ^| Ryan ^| Full Team
echo ====================================================================
echo.

start http://127.0.0.1:8001

echo You can close this launcher window ^(keep the server window open while rehearsing^).
pause
