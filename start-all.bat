@echo off
chcp 65001 >nul
title CramEngine + CortexPrep API Launcher

echo ========================================================
echo   Khoi dong CortexPrep API (8000) + CramEngine (3001/5173)
echo ========================================================
echo.

cd /d "%~dp0"

REM Mo trinh duyet sau 3 giay
start "" cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:5173/"

REM Chay toan bo he thong qua dev.mjs
npm run dev

pause
