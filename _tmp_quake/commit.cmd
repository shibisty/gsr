@echo off
cd /d "%~dp0\.."
git add -A -- . ":!_tmp_quake" ":!_tmp_hpl"
git commit -F _tmp_quake\msg-gsr.txt
cd /d "%~dp0\..\..\ext-gs"
git add -A
git commit -F ..\gsr\_tmp_quake\msg-ext.txt
echo DONE
pause
