@echo off
title Roomly - Serveur
color 0B

echo ==================================================================
echo    ROOMLY - Demarrage du serveur
echo ==================================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    color 0C
    echo [ERREUR] Node.js n'est pas installe. Lancez d'abord install.bat
    pause
    exit /b 1
)

if not exist "node_modules" (
    color 0E
    echo [INFO] Dependances manquantes. Lancez d'abord install.bat
    pause
    exit /b 1
)

if not exist "roomly.db" (
    color 0E
    echo [INFO] Base de donnees absente. Lancez d'abord install.bat
    pause
    exit /b 1
)

if not exist ".next" (
    echo [1/2] Compilation de l'application ^(premiere fois : 1-3 minutes^)...
    call npm run build
    if %errorlevel% neq 0 (
        color 0C
        echo [ERREUR] La compilation a echoue.
        pause
        exit /b 1
    )
    echo.
)

echo [2/2] Lancement du serveur sur http://localhost:3000 ...
echo       ^(laissez cette fenetre ouverte - fermez-la pour arreter^)
echo.

start "" http://localhost:3000
call npm run start

echo.
echo Serveur arrete. Au revoir !
pause
