@echo off
setlocal
cd /d "%~dp0"
py -3 -m venv .venv
if errorlevel 1 goto :error
.venv\Scripts\python.exe -m pip install --upgrade pip
.venv\Scripts\python.exe -m pip install -r requirements.txt
if errorlevel 1 goto :error
echo Dependencies installed. Run start-windows.bat
goto :eof
:error
echo Could not install dependencies. Make sure Python 3 and pip are installed.
pause
