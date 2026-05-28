@echo off
cd /d "%~dp0"

set "PYTHON_EXE=C:\Users\dydtm\AppData\Local\Python\bin\python.exe"

if exist "%PYTHON_EXE%" (
  "%PYTHON_EXE%" -m http.server 8000 --bind 127.0.0.1
  exit /b %ERRORLEVEL%
)

py -m http.server 8000 --bind 127.0.0.1
