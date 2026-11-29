@echo off
setlocal
pushd "%~dp0"
node scripts/build.mjs
if errorlevel 1 goto failed
echo Open the address printed below in your browser. Keep this window open while using the preview.
node tests/preview.mjs --serve
if errorlevel 1 goto failed
popd
exit /b 0
:failed
echo Preview could not start. Check Node.js 24 or later and the error above.
pause
popd
exit /b 1
