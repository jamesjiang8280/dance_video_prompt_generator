@echo off
chcp 65001 >nul
setlocal
title H3 Hot Dance Storyboard - Local Server (16678)

set "PORT=16678"
set "ROOT=%~dp0"

REM 选择 Python 解释器：python 优先，其次 py -3
set "PY=python"
python --version >nul 2>nul
if errorlevel 1 (
  set "PY=py -3"
  py -3 --version >nul 2>nul
)
if errorlevel 1 (
  echo 未检测到 Python，将直接用默认浏览器打开 index.html。
  echo 注意：新建/打开/删除/保存项目需要本地服务，请安装 Python 后重新运行本脚本。
  start "" "%ROOT%index.html"
  exit /b 0
)

REM 端口占用检测：固定端口 16678，占用时自动关闭占用进程后继续启动
set "FOUND=0"
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":%PORT% " ^| findstr /i "LISTENING"') do (
  set "FOUND=1"
  echo 检测到端口 %PORT% 已被占用，正在关闭进程 PID %%a ...
  taskkill /PID %%a /F >nul 2>nul
)
if "%FOUND%"=="1" (
  echo 正在等待端口释放...
  ping -n 2 127.0.0.1 >nul
  netstat -ano | findstr ":%PORT% " | findstr /i "LISTENING" >nul
  if not errorlevel 1 (
    echo 错误：无法关闭占用端口 %PORT% 的进程，请手动处理后重试。
    echo 当前占用 %PORT% 端口的进程：
    netstat -ano | findstr ":%PORT% " | findstr /i "LISTENING"
    exit /b 1
  )
  echo 占用进程已关闭，继续启动服务。
)

echo 本地服务已启动：http://127.0.0.1:%PORT%/index.html
echo 在浏览器中打开该地址；关闭此窗口即可停止服务。
echo.

REM 稍等片刻再打开浏览器，确保服务已就绪
start "" /min powershell -NoProfile -Command "Start-Sleep -Milliseconds 800; Start-Process 'http://127.0.0.1:%PORT%/index.html'"

%PY% "%ROOT%server.py" %PORT%
