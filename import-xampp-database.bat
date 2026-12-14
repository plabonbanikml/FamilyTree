@echo off
setlocal EnableExtensions

set "PROJECT_ROOT=%~dp0"
set "SQL_FILE=%~1"
if not defined SQL_FILE set "SQL_FILE=%PROJECT_ROOT%familytree_dev.sql"
set "DB_NAME=familytree_dev"
set "NO_PAUSE="
if /i "%~2"=="/silent" set "NO_PAUSE=1"

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is required for the database table verification step.
  echo Install Node.js, then run this file again.
  call :pause_if_interactive
  exit /b 1
)

set "XAMPP_ROOT=%XAMPP_HOME%"
if not defined XAMPP_ROOT if exist "C:\xampp\mysql\bin\mysql.exe" set "XAMPP_ROOT=C:\xampp"
if not defined XAMPP_ROOT if exist "D:\xampp\mysql\bin\mysql.exe" set "XAMPP_ROOT=D:\xampp"
if not defined XAMPP_ROOT if exist "E:\xampp\mysql\bin\mysql.exe" set "XAMPP_ROOT=E:\xampp"

if not defined XAMPP_ROOT (
  echo [ERROR] XAMPP was not found in C:\xampp, D:\xampp, or E:\xampp.
  echo Set XAMPP_HOME to the XAMPP folder and run this file again.
  call :pause_if_interactive
  exit /b 1
)

set "MYSQL=%XAMPP_ROOT%\mysql\bin\mysql.exe"
set "MYSQLADMIN=%XAMPP_ROOT%\mysql\bin\mysqladmin.exe"
if not exist "%MYSQL%" (
  echo [ERROR] mysql.exe was not found at "%MYSQL%".
  call :pause_if_interactive
  exit /b 1
)

"%MYSQLADMIN%" --host=127.0.0.1 --port=3306 --user=root ping >nul 2>nul
if errorlevel 1 (
  echo Starting XAMPP MySQL...
  if exist "%XAMPP_ROOT%\mysql\bin\mysqld.exe" (
    if exist "%XAMPP_ROOT%\mysql\bin\my.ini" (
      start "" /b "%XAMPP_ROOT%\mysql\bin\mysqld.exe" --defaults-file="%XAMPP_ROOT%\mysql\bin\my.ini"
    ) else (
      start "" /b "%XAMPP_ROOT%\mysql\bin\mysqld.exe"
    )
  )
  call :wait_for_mysql
  if errorlevel 1 (
    if exist "%XAMPP_ROOT%\xampp-control.exe" start "" "%XAMPP_ROOT%\xampp-control.exe"
    echo [ERROR] XAMPP MySQL did not start automatically.
    echo Check the MySQL status in XAMPP Control Panel, then run this file again.
    call :pause_if_interactive
    exit /b 1
  )
  echo MySQL is running.
)

echo Setting the current MySQL packet limit for image data imports...
"%MYSQL%" --host=127.0.0.1 --port=3306 --user=root --max-allowed-packet=67108864 --execute="SET GLOBAL max_allowed_packet = 67108864;"
if errorlevel 1 (
  echo [ERROR] Could not raise max_allowed_packet to 64 MiB.
  echo The SQL dump contains image data that may exceed XAMPP's default packet limit.
  call :pause_if_interactive
  exit /b 1
)

echo Checking the target database "%DB_NAME%"...
"%MYSQL%" --host=127.0.0.1 --port=3306 --user=root --default-character-set=utf8mb4 --execute="CREATE DATABASE IF NOT EXISTS `%DB_NAME%` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
if errorlevel 1 (
  echo [ERROR] Could not create/access "%DB_NAME%".
  echo Check the XAMPP root account and port 3306.
  call :pause_if_interactive
  exit /b 1
)

set "DB_STATE="
set "DB_STATE_FILE=%TEMP%\familytree-db-state-%RANDOM%.txt"
"%MYSQL%" --host=127.0.0.1 --port=3306 --user=root --default-character-set=utf8mb4 --batch --skip-column-names --execute="SELECT IF(COUNT(*) = 0, 'EMPTY', 'HAS_TABLES') FROM information_schema.tables WHERE table_schema = '%DB_NAME%' AND table_type = 'BASE TABLE';" > "%DB_STATE_FILE%" 2>nul
if errorlevel 1 (
  del "%DB_STATE_FILE%" >nul 2>nul
  echo [ERROR] Could not read target database status.
  call :pause_if_interactive
  exit /b 1
)
set /p DB_STATE=<"%DB_STATE_FILE%"
del "%DB_STATE_FILE%" >nul 2>nul

if /i "%DB_STATE%"=="EMPTY" goto :import_dump
if /i not "%DB_STATE%"=="HAS_TABLES" (
  echo [ERROR] Could not determine whether the target database is empty.
  call :pause_if_interactive
  exit /b 1
)

echo Existing database found. Verifying it without re-importing...
node "%PROJECT_ROOT%scripts\verify-xampp-import.mjs" "%MYSQL%" "%DB_NAME%"
if errorlevel 1 (
  echo [STOP] Existing database is incomplete; it was not changed.
  echo Restore a backup or review the missing tables before continuing.
  call :pause_if_interactive
  exit /b 1
)
goto :ready

:import_dump
if not exist "%SQL_FILE%" (
  echo [ERROR] SQL dump not found:
  echo         "%SQL_FILE%"
  echo Copy familytree_dev.sql beside this project or drag the .sql file onto this .bat.
  call :pause_if_interactive
  exit /b 1
)

echo Importing "%SQL_FILE%" into "%DB_NAME%"...
"%MYSQL%" --host=127.0.0.1 --port=3306 --user=root --default-character-set=utf8mb4 --max-allowed-packet=67108864 "%DB_NAME%" < "%SQL_FILE%"
if errorlevel 1 (
  echo [ERROR] Import failed. The database may contain a partial import.
  echo Do not rerun until the partial database has been reviewed or removed.
  call :pause_if_interactive
  exit /b 1
)

echo Verifying all tables and migrations required by the current project...
node "%PROJECT_ROOT%scripts\verify-xampp-import.mjs" "%MYSQL%" "%DB_NAME%"
if errorlevel 1 (
  echo [ERROR] Database import finished, but verification failed.
  echo Do not present this database as ready.
  call :pause_if_interactive
  exit /b 1
)

:ready
echo.
echo [DONE] XAMPP database is ready: %DB_NAME%
echo The project .env DATABASE_URL must point to this database on port 3306.
call :pause_if_interactive
exit /b 0

:pause_if_interactive
if "%NO_PAUSE%"=="1" exit /b 0
pause
exit /b 0

:wait_for_mysql
for /l %%I in (1,1,20) do (
  timeout /t 1 /nobreak >nul
  "%MYSQLADMIN%" --host=127.0.0.1 --port=3306 --user=root ping >nul 2>nul
  if not errorlevel 1 exit /b 0
)
exit /b 1
