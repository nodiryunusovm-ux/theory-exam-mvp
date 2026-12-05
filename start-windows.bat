@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title RoadReady - запуск

echo.
echo  ==========================================
echo    RoadReady - локальный запуск
echo  ==========================================
echo.

rem --- 1. Node.js --------------------------------------------------------
where node >nul 2>nul
if errorlevel 1 (
  echo [!] Node.js не найден.
  echo     Установите версию LTS с https://nodejs.org ^(страница сейчас откроется^),
  echo     затем закройте это окно и снова запустите start-windows.bat.
  start "" https://nodejs.org/
  echo.
  pause
  exit /b 1
)
for /f "delims=" %%v in ('node -v') do echo [ok] Node.js %%v

rem --- 2. Файлы настроек -------------------------------------------------
if not exist "backend\.env" (
  copy "backend\.env.example" "backend\.env" >nul
  echo [ok] Создан backend\.env
)
if not exist "frontend\.env" (
  copy "frontend\.env.example" "frontend\.env" >nul
  echo [ok] Создан frontend\.env
)

rem --- 3. Зависимости (только при первом запуске) ------------------------
if not exist "backend\node_modules\" (
  echo.
  echo [..] Устанавливаю зависимости бэкенда - это несколько минут...
  pushd backend
  call npm install
  if errorlevel 1 (
    popd
    echo [!] npm install в backend завершился с ошибкой. Пришлите текст ошибки выше.
    pause
    exit /b 1
  )
  popd
)
if not exist "frontend\node_modules\" (
  echo.
  echo [..] Устанавливаю зависимости фронтенда - это несколько минут...
  pushd frontend
  call npm install
  if errorlevel 1 (
    popd
    echo [!] npm install в frontend завершился с ошибкой. Пришлите текст ошибки выше.
    pause
    exit /b 1
  )
  popd
)

rem --- 4. Запуск -----------------------------------------------------------
echo.
echo [..] Запускаю API ^(окно "RoadReady API"^) и сайт ^(окно "RoadReady Web"^)...
start "RoadReady API" cmd /k "cd /d "%~dp0backend" && npm run dev:local"
start "RoadReady Web" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo [..] Жду, пока поднимется API. При первом запуске скачивается MongoDB -
echo      это может занять несколько минут...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$deadline=(Get-Date).AddMinutes(15); while((Get-Date) -lt $deadline){ try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 3 http://localhost:5000/api/health | Out-Null; exit 0 } catch { Start-Sleep -Seconds 2 } }; exit 1"
if errorlevel 1 (
  echo [!] API не ответил за 15 минут. Посмотрите ошибки в окне "RoadReady API".
  pause
  exit /b 1
)

echo [ok] API работает: http://localhost:5000/api/health
start "" http://localhost:5173
echo.
echo  Сайт: http://localhost:5173
echo  Вход администратора - в файле ЗАПУСК.txt
echo  Чтобы остановить - закройте окна "RoadReady API" и "RoadReady Web".
echo.
pause
