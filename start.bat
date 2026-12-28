@echo off
title Roomly - Serveur
color 0B

echo ==================================================================
echo    ROOMLY - Demarrage du serveur
echo ==================================================================
echo.

where node >nul 2>nul
if errorlevel 1 goto NO_NODE

if not exist "node_modules" goto NO_DEPS

REM --- Fichier .env (cle securisee generee automatiquement) -----------
if not exist ".env" (
    echo [INFO] Fichier .env absent : creation automatique...
    copy .env.example .env >nul
)
call npm run generate-secret
if errorlevel 1 goto ENV_ERROR

REM --- Base de donnees SQLite : prisma\roomly.db ---------------------
REM (Prisma la cree dans le dossier prisma\ ; en cas d'absence,
REM  elle est recreee automatiquement — plus d'impasse possible.)
if exist "prisma\roomly.db" goto BUILD

color 0E
echo [INFO] Base de donnees absente : creation automatique...
call npx prisma db push
if errorlevel 1 goto DB_ERROR
call npm run seed
if errorlevel 1 goto SEED_ERROR
color 0B
echo.

:BUILD
if exist ".next" goto RUN
echo [1/2] Compilation de l'application ^(premiere fois : 1-3 minutes^)...
call npm run build
if errorlevel 1 goto BUILD_ERROR
echo.

:RUN
echo [2/2] Lancement du serveur sur http://localhost:3000 ...
echo       ^(laissez cette fenetre ouverte - fermez-la pour arreter^)
echo.

start "" http://localhost:3000
call npm run start

echo.
echo Serveur arrete. Au revoir !
pause
exit /b 0

:NO_NODE
color 0C
echo [ERREUR] Node.js n'est pas installe. Lancez d'abord install.bat
pause
exit /b 1

:NO_DEPS
color 0E
echo [INFO] Dependances manquantes. Lancez d'abord install.bat
pause
exit /b 1

:ENV_ERROR
color 0C
echo [ERREUR] Impossible de preparer le fichier .env.
pause
exit /b 1

:DB_ERROR
color 0C
echo [ERREUR] La creation de la base de donnees a echoue.
pause
exit /b 1

:SEED_ERROR
color 0C
echo [ERREUR] Le remplissage de la base a echoue.
pause
exit /b 1

:BUILD_ERROR
color 0C
echo [ERREUR] La compilation a echoue.
pause
exit /b 1
