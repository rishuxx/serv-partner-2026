@echo off
echo ========================================================
echo   Serventica Partner App - USB Quick Reconnect
echo ========================================================
echo.
echo [1/3] Checking connected ADB devices...
adb devices
echo.
echo [2/3] Setting up port reverse (tcp:8082 -> tcp:8082)...
adb reverse tcp:8082 tcp:8082
adb reverse tcp:8081 tcp:8082
echo.
echo [3/3] Opening Partner App on device...
adb shell am start -n com.serventica.partner/.MainActivity
echo.
echo ========================================================
echo   SUCCESS! App reconnected and opened.
echo   Press 'r' in your Metro terminal to reload if needed.
echo ========================================================
