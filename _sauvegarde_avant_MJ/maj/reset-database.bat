@echo off
title Roomly - Reinitialiser la base de donnees
color 0E

echo ==================================================================
echo    ATTENTION : toutes les donnees seront supprimees
echo    (reservations, utilisateurs, salles, evaluations...)
echo ==================================================================
echo.
set /p CONFIRM=Voulez-vous continuer ? (O/N) :
if /i not "%CONFIRM%"=="O" (
    echo Annule.
    pause
    exit /b 0
)

REM La base SQLite de Prisma se trouve dans prisma\roomly.db
if exist "prisma\roomly.db" del "prisma\roomly.db"
if exist "prisma\roomly.db-journal" del "prisma\roomly.db-journal"
if exist "roomly.db" del "roomly.db"
if exist "roomly.db-journal" del "roomly.db-journal"

echo Recreation de la base avec les comptes par defaut...
call npx prisma db push --force-reset
call npm run seed

echo.
echo Base reinitialisee. Comptes par defaut :
echo   admin@roomly.local / Admin@2026
echo   secretary@roomly.local / Secret@2026
echo.
pause
