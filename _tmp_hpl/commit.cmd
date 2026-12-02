@echo off
cd /d "%~dp0\.."
git add -A -- . ":!_tmp_hpl"
git commit -F _tmp_hpl\msg-gsr.txt
cd /d "%~dp0\..\..\ext-gs"
git add -A
git commit -F ..\gsr\_tmp_hpl\msg-ext.txt
cd /d "%~dp0\..\..\gmv"
git add tools/hpl-plan.ts
git commit -F ..\gsr\_tmp_hpl\msg-gmv.txt
echo DONE
pause
