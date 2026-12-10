@echo off
echo.
echo === VaultMind - Starting Gateway + Dashboard ===
echo.
echo Open your browser to the URL shown below after startup
echo.
cd /d "%~dp0"
if not exist "dashboard\dist\index.html" (
echo Run npm ci and npm run build from the repository folder first.
exit /b 1
)
node packages\cli\dist\index.js gateway start --port 3080
pause
