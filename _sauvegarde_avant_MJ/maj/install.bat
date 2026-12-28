@echo off
title Roomly - Installation (premiere fois)
color 0A

echo ==================================================================
echo    ROOMLY - Installation de la plateforme
echo    Plateforme de reservation de salles de reunion
echo ==================================================================
echo.
echo Ce script va :
echo   1. Verifier Node.js
echo   2. Installer les dependances (npm install)
echo   3. Creer la base de donnees SQLite
echo   4. Creer les comptes par defaut + donnees de demonstration
echo.
echo ------------------------------------------------------------------
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    color 0C
    echo [ERREUR] Node.js n'est pas installe ou n'est pas dans le PATH.
    echo.
    echo Telechargez Node.js "LTS" ici : https://nodejs.org/
    echo Installez-le avec les options par defaut, puis relancez ce fichier.
    echo.
    pause
    exit /b 1
)

echo [1/4] Node.js detecte :
node -v
echo.

echo [2/4] Installation des dependances...
echo       ^(cela peut prendre 2 a 5 minutes selon votre connexion^)
call npm install --no-audit --no-fund
if %errorlevel% neq 0 (
    color 0C
    echo [ERREUR] L'installation a echoue. Verifiez votre connexion internet.
    pause
    exit /b 1
)
echo.

if not exist ".env" (
    echo [INFO] Creation du fichier .env a partir de .env.example...
    copy .env.example .env >nul
)

REM Cle de signature unique et aleatoire pour cette installation
REM (empeche deux installations de partager le meme secret de session).
call npm run generate-secret
if %errorlevel% neq 0 (
    color 0C
    echo [ERREUR] La generation de la cle de securite a echoue.
    pause
    exit /b 1
)
echo.

echo [3/4] Creation de la base de donnees SQLite...
call npx prisma db push
if %errorlevel% neq 0 (
    color 0C
    echo [ERREUR] La creation de la base a echoue.
    pause
    exit /b 1
)
echo.

echo [4/4] Creation des comptes par defaut et des donnees de demonstration...
call npm run seed
if %errorlevel% neq 0 (
    color 0C
    echo [ERREUR] Le remplissage de la base a echoue.
    pause
    exit /b 1
)

echo.
echo ==================================================================
echo    INSTALLATION TERMINEE !
echo ==================================================================
echo.
echo    Comptes par defaut :
echo      ADMIN      : admin@roomly.local      / Admin@2026
echo      SECRETARIAT: secretary@roomly.local  / Secret@2026
echo      EMPLOYE    : karim@roomly.local      / Karim@2026
echo.
echo    Prochaine etape : double-cliquez sur start.bat
echo ==================================================================
echo.
pause
