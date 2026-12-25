@echo off
title FamilyTree - Auto Setup & Launcher
setlocal
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js is not installed! Please install Node.js LTS from https://nodejs.org
  pause
  exit /b 1
)

node scripts\setup-and-run.mjs
if errorlevel 1 (
  echo.
  echo Setup encountered an error. Press any key to close...
  pause >nul
)
