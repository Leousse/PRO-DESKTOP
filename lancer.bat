@echo off
rem Lance Bureau sans console (pyw/pythonw), sinon avec console.
cd /d "%~dp0"
where pyw >nul 2>nul && (start "" pyw -3 app.py & exit /b)
where pythonw >nul 2>nul && (start "" pythonw app.py & exit /b)
start "Bureau" python app.py
