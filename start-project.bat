@echo off
title FamilyTree - Restore and Start
setlocal EnableExtensions
set "PROJECT_ROOT=%~dp0"
cd /d "%PROJECT_ROOT%"

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is required. Install Node.js LTS and run this file again.
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm is required. Reinstall Node.js with npm included.
  pause
  exit /b 1
)

node "%PROJECT_ROOT%scripts\prepare-xampp-env.mjs"
if errorlevel 1 (
  echo [ERROR] Could not prepare the local database connection.
  pause
  exit /b 1
)

echo.
echo [1/5] Starting XAMPP MySQL and restoring/verifying familytree_dev...
call "%PROJECT_ROOT%import-xampp-database.bat" "%PROJECT_ROOT%familytree_dev.sql" /silent
if errorlevel 1 (
  echo.
  echo [STOP] Database setup did not finish. Review the error above before retrying.
  pause
  exit /b 1
)

if not exist "%PROJECT_ROOT%node_modules\next\package.json" (
  echo.
echo [2/5] Installing project packages with npm ci. Internet access is required.
  call npm.cmd ci
  if errorlevel 1 (
    echo [ERROR] npm ci failed. Check internet access and try again.
    pause
    exit /b 1
  )
) else (
  echo.
echo [2/5] Project packages are already installed.
)

echo.
echo [3/5] Applying any pending Prisma migrations...
call npm.cmd run db:deploy
if errorlevel 1 (
  echo [ERROR] Prisma migration failed. The application was not started.
  pause
  exit /b 1
)

echo.
echo [4/5] Opening VS Code and starting Prisma Studio...
set "VSCODE_COMMAND="
where code >nul 2>nul
if not errorlevel 1 set "VSCODE_COMMAND=code"
if not defined VSCODE_COMMAND if exist "%LOCALAPPDATA%\Programs\Microsoft VS Code\Code.exe" set "VSCODE_COMMAND=%LOCALAPPDATA%\Programs\Microsoft VS Code\Code.exe"
if not defined VSCODE_COMMAND if exist "%ProgramFiles%\Microsoft VS Code\Code.exe" set "VSCODE_COMMAND=%ProgramFiles%\Microsoft VS Code\Code.exe"
if not defined VSCODE_COMMAND if exist "%ProgramFiles(x86)%\Microsoft VS Code\Code.exe" set "VSCODE_COMMAND=%ProgramFiles(x86)%\Microsoft VS Code\Code.exe"
if defined VSCODE_COMMAND (
  start "" "%VSCODE_COMMAND%" "%PROJECT_ROOT%"
  echo VS Code opened with the project folder.
) else (
  echo [INFO] VS Code was not found; continuing without opening it.
)

set "XAMPP_ROOT=%XAMPP_HOME%"
if not defined XAMPP_ROOT if exist "C:\xampp\xampp-control.exe" set "XAMPP_ROOT=C:\xampp"
if not defined XAMPP_ROOT if exist "D:\xampp\xampp-control.exe" set "XAMPP_ROOT=D:\xampp"
if not defined XAMPP_ROOT if exist "E:\xampp\xampp-control.exe" set "XAMPP_ROOT=E:\xampp"
if defined XAMPP_ROOT if exist "%XAMPP_ROOT%\xampp-control.exe" start "" "%XAMPP_ROOT%\xampp-control.exe"

if not exist "%PROJECT_ROOT%node_modules\prisma\build\index.js" (
  echo [ERROR] Prisma CLI is unavailable; npm package installation may be incomplete.
  pause
  exit /b 1
)
curl.exe --silent --output nul --max-time 2 http://localhost:5555
if not errorlevel 1 goto :studio_ready
start "FamilyTree Prisma Studio" /D "%PROJECT_ROOT%" cmd.exe /k npx.cmd prisma studio --port 5555 --browser none

set "STUDIO_READY="
for /l %%I in (1,1,40) do (
  curl.exe --silent --output nul --max-time 2 http://localhost:5555
  if not errorlevel 1 goto :studio_ready
  timeout /t 2 /nobreak >nul
)
echo [WARN] Prisma Studio did not respond on port 5555; check its console window.
goto :start_app

:studio_ready
start "" http://localhost:5555

:start_app
echo.
echo [5/5] Starting the development server...
start "FamilyTree Dev Server" /D "%PROJECT_ROOT%" cmd.exe /k npm.cmd run dev

for /l %%I in (1,1,40) do (
  curl.exe --silent --output nul --max-time 2 http://localhost:3000/api/auth/get-session
  if not errorlevel 1 goto :app_ready
  timeout /t 2 /nobreak >nul
)

echo [ERROR] The app did not respond on http://localhost:3000 within 80 seconds.
echo Check the FamilyTree Dev Server window for the error.
pause
exit /b 1

:app_ready
echo.
echo [DONE] Database verified and FamilyTree is running at http://localhost:3000/login
start "" http://localhost:3000/login
exit /b 0
