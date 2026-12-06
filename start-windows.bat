@echo off
setlocal
cd /d "%~dp0"
title tezzPrava - setup
if not exist "logs\" mkdir logs

rem Keep npm's cache and temporary files next to the project, on the same
rem drive, instead of the user profile on C:.
set "npm_config_cache=%~dp0.npm-cache"
if not exist "%~dp0.tmp\" mkdir "%~dp0.tmp"
set "TEMP=%~dp0.tmp"
set "TMP=%~dp0.tmp"

echo.
echo  ==========================================
echo    tezzPrava - local start
echo  ==========================================
echo.

rem --- 1. Node.js -----------------------------------------------------------
where node >nul 2>nul
if errorlevel 1 (
  echo [!] Node.js was not found.
  echo     Install the LTS version from https://nodejs.org - the page opens now -
  echo     then close this window and run start-windows.bat again.
  start "" https://nodejs.org/
  echo.
  pause
  exit /b 1
)
for /f "delims=" %%v in ('node -v') do echo [ok] Node.js %%v

rem --- Free disk space: packages + MongoDB need about 2 GB on first start ---
powershell -NoProfile -Command "$d = Get-PSDrive -Name '%~d0'.TrimEnd(':'); $gb = [math]::Round($d.Free/1GB,1); Write-Host ('[..] Free space on drive %~d0 ' + $gb + ' GB'); if ($d.Free -lt 2GB) { exit 1 }"
if errorlevel 1 (
  echo [!] Less than 2 GB free on drive %~d0 - installation will fail.
  echo     Free up space or move this folder to another drive, then run again.
  pause
  exit /b 1
)

rem --- 2. Settings files ---------------------------------------------------
if not exist "backend\.env" (
  copy "backend\.env.example" "backend\.env" >nul
  echo [ok] Created backend\.env
)
if not exist "frontend\.env" (
  copy "frontend\.env.example" "frontend\.env" >nul
  echo [ok] Created frontend\.env
)

rem --- 3. Dependencies -------------------------------------------------------
rem npm writes node_modules\.package-lock.json only after a complete install,
rem so an interrupted install is detected and repeated.
if not exist "backend\node_modules\.package-lock.json" (
  echo.
  echo [..] Installing backend packages, a few minutes. Log: logs\backend-install.log
  pushd backend
  call npm install > "..\logs\backend-install.log" 2>&1 || (
    popd
    echo [!] Backend install failed. See logs\backend-install.log
    pause
    exit /b 1
  )
  popd
  echo [ok] Backend packages installed
)
if not exist "frontend\node_modules\.package-lock.json" (
  echo.
  echo [..] Installing frontend packages, a few minutes. Log: logs\frontend-install.log
  pushd frontend
  call npm install > "..\logs\frontend-install.log" 2>&1 || (
    popd
    echo [!] Frontend install failed. See logs\frontend-install.log
    pause
    exit /b 1
  )
  popd
  echo [ok] Frontend packages installed
)

rem --- 4. Start ----------------------------------------------------------------
echo.
echo [..] Starting API (window "tezzPrava API", log logs\api.log)
start "tezzPrava API" cmd /k "cd /d "%~dp0backend" && echo tezzPrava API - do not close this window. Log: logs\api.log && npm run dev:local > ..\logs\api.log 2>&1"
echo [..] Starting site (window "tezzPrava Web", log logs\web.log)
start "tezzPrava Web" cmd /k "cd /d "%~dp0frontend" && echo tezzPrava Web - do not close this window. Log: logs\web.log && npm run dev > ..\logs\web.log 2>&1"

echo.
echo [..] Waiting for the API. The first start downloads MongoDB, which can take
echo      10-20 minutes on a slow connection...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$deadline=(Get-Date).AddMinutes(30); while((Get-Date) -lt $deadline){ try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 3 http://localhost:5000/api/health | Out-Null; exit 0 } catch { Start-Sleep -Seconds 3 } }; exit 1"
if errorlevel 1 (
  echo [!] The API did not answer in 30 minutes. See logs\api.log
  pause
  exit /b 1
)

echo [ok] API is running: http://localhost:5000/api/health
start "" http://localhost:5173
echo.
echo  Site: http://localhost:5173
echo  Admin login: see the instructions .txt file in this folder
echo  To stop: close the "tezzPrava API" and "tezzPrava Web" windows.
echo.
pause
