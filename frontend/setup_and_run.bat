@echo off
cd /d "%~dp0"
echo Setting up frontend...
call npm install
if errorlevel 1 (
    echo Failed to install. Install Node.js from https://nodejs.org/
    pause
    exit /b 1
)
echo.
echo Starting frontend on http://localhost:5173
echo.
npm run dev
