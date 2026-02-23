@echo off
cd /d "%~dp0"
echo Setting up backend...
if not exist venv (
    py -3 -m venv venv
    if errorlevel 1 (
        python -m venv venv
    )
    if errorlevel 1 (
        echo Failed to create venv. Install Python from https://www.python.org/downloads/
        pause
        exit /b 1
    )
)
call venv\Scripts\activate.bat
pip install -r requirements.txt
if errorlevel 1 ( pause & exit /b 1 )
echo.
echo Starting backend on http://localhost:8080
echo API docs: http://localhost:8080/docs
echo.
uvicorn main:app --reload --port 8080
