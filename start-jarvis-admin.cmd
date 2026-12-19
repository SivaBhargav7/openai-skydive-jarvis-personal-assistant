@echo off
if /i "%~1"=="--elevated" goto :run
powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -ArgumentList '--elevated' -Verb RunAs"
exit /b

:run
cd /d "%~dp0"
npm start
pause
