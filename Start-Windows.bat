@echo off
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" goto ready
where py >nul 2>&1
if errorlevel 1 (python -m venv .venv) else (py -3 -m venv .venv)
if errorlevel 1 goto failed
:ready
.venv\Scripts\python.exe -c "import playwright.async_api" 2>nul || .venv\Scripts\python.exe -m pip install -r requirements.txt
if errorlevel 1 goto failed
.venv\Scripts\python.exe bridge.py
if not errorlevel 1 exit /b
:failed
echo Please install Python 3.10+ and Chrome or Edge, then retry. See README.md.
pause
