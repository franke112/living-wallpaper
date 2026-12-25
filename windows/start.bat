@echo off
rem Starts the program from the source: windows\start.bat --window   (an ordinary window)   or   windows\start.bat   (behind the icons)
rem The first time it makes windows\.venv and fetches PySide6 from PyPI, about 250 MB. Needs 64-bit Python 3.10 or later from python.org.
cd /d "%~dp0"
if exist .venv\Scripts\python.exe goto run
py -3 -m venv .venv || goto fail
.venv\Scripts\python.exe -m pip install -r requirements.txt || goto fail
:run
.venv\Scripts\python.exe bakgrund.py %*
exit /b %errorlevel%
:fail
echo Could not make windows\.venv. Is 64-bit Python installed?
exit /b 1
