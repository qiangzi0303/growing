@echo off
setlocal
python -X utf8 "%~dp0scripts\team.py" commit
set "result=%errorlevel%"
if not defined GROWING_NO_PAUSE pause
exit /b %result%
