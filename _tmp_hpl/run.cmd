@echo off
rem Level plans and item catalogs for Penumbra / Amnesia (gsr).
cd /d "%~dp0"
set STEAM=C:\Program Files (x86)\Steam\steamapps\common
node hpl-plan.mjs "%STEAM%\Amnesia The Dark Descent" plans\amnesia-tdd maps/main/ch01/ maps/main/ch02/ maps/main/ch03/ maps/ptest/
node hpl-plan.mjs "%STEAM%\Machine for Pigs" plans\amnesia-amfp maps/
node hpl-plan.mjs "%STEAM%\Penumbra Overture\redist" plans\penumbra-overture maps/
cd ..
node _tmp_hpl\hpl-build.mjs amnesia-tdd "%STEAM%\Amnesia The Dark Descent"
node _tmp_hpl\hpl-build.mjs amnesia-amfp "%STEAM%\Machine for Pigs"
node _tmp_hpl\hpl-build.mjs penumbra-overture "%STEAM%\Penumbra Overture"
echo DONE
pause
