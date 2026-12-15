@echo off
chcp 65001
cd /d "%~dp0"

if exist "星洛谷狂想曲.exe" (
  start "" "星洛谷狂想曲.exe"
  exit /b
)
if exist "星洛谷狂想曲-FX1.4.exe" (
  start "" "星洛谷狂想曲-FX1.4.exe"
  exit /b
)
if exist "星洛谷狂想曲-FX1.3.exe" (
  start "" "星洛谷狂想曲-FX1.3.exe"
  exit /b
)
if exist "星洛谷狂想曲-FX1.2.exe" (
  start "" "星洛谷狂想曲-FX1.2.exe"
  exit /b
)
if exist "星洛谷狂想曲-FX1.0.exe" (
  start "" "星洛谷狂想曲-FX1.0.exe"
  exit /b
)
if exist "node_modules\electron\dist\electron.exe" (
  start "" "node_modules\electron\dist\electron.exe" .
  exit /b
)
echo 找不到游戏主程序。
pause
