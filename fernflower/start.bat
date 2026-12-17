@echo off
rem FernFlower - local server for Spotify login and online lyrics
rem Opens http://127.0.0.1:5173/ (add this exact address as the Redirect URI in your Spotify app)
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1"
pause
