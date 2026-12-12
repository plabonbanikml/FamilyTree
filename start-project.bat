@echo off
setlocal
cd /d "%~dp0"
echo Starting FamilyTree Automatic Setup ^& Dev Server...
node scripts\setup-and-run.mjs
if errorlevel 1 (
  echo.
  echo Setup encountered an error. Press any key to close...
  pause >nul
)
