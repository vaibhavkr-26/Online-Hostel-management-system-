@echo off
echo ================================================
echo   HOSTILERZ - Frontend Error Fix
echo ================================================
echo.
echo This will restart the FRONTEND Vite dev server
echo with all the toLocaleString() fixes applied.
echo.
echo ------------------------------------------------
echo STEP 1: Stopping any running Node servers...
echo ------------------------------------------------
taskkill /F /IM node.exe 2>nul
if %ERRORLEVEL% EQU 0 (
    echo   [OK] Stopped all Node processes
) else (
    echo   [OK] No running servers found
)
timeout /t 2 >nul

echo.
echo ------------------------------------------------
echo STEP 2: Starting Backend Server...
echo ------------------------------------------------
start "HOSTILERZ Backend" cmd /k "cd /d %~dp0 && npm start"
timeout /t 3 >nul

echo.
echo ------------------------------------------------
echo STEP 3: Starting Frontend Vite Server...
echo ------------------------------------------------
start "HOSTILERZ Frontend" cmd /k "cd /d %~dp0client && npm run dev"
timeout /t 3 >nul

echo.
echo ================================================
echo   BOTH SERVERS STARTED!
echo ================================================
echo.
echo You should now have 2 terminal windows:
echo  1. Backend (port 5000) - Express/MongoDB server
echo  2. Frontend (port 5173) - Vite dev server
echo.
echo NEXT STEPS:
echo  1. Wait for both servers to show "ready" message
echo  2. Open browser to: http://localhost:5173
echo  3. Hard refresh: Ctrl + Shift + R
echo  4. Try opening Fees and Wardens tabs
echo.
echo If still seeing errors:
echo  - Check the Frontend terminal for build errors
echo  - Make sure you see "ready in XXXms" in frontend window
echo  - Clear browser cache completely
echo.
echo Press any key to close this window...
pause >nul
