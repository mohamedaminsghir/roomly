@echo off
setlocal
title Roomly - Mise a jour de securite
color 0B

echo ==================================================================
echo    ROOMLY - MISE A JOUR DE SECURITE (decembre 2026)
echo ==================================================================
echo.
echo    Corrige :
echo     - start.bat qui affichait "Base de donnees absente"
echo     - secret de session partage entre toutes les installations
echo     - redirection ouverte apres connexion
echo     - en-tetes de securite (CSP, COOP, CORP) manquants
echo     - double limitation de debit (compte + origine IP)
echo     - dependances vulnerables (zod, postcss) : audit prod = 0
echo     - plus : tests unitaires, README, CI GitHub, LICENSE
echo.
echo    Vos donnees (base SQLite) sont conservees a l'identique.
echo.

where node >nul 2>nul
if errorlevel 1 (
    color 0C
    echo [ERREUR] Node.js requis. Installez Node.js LTS puis relancez ce script.
    pause
    exit /b 1
)

echo 1) Faites GLISSER dans cette fenetre noire le dossier Roomly de
echo    votre installation ^(ex: C:\Users\VotreNom\Roomly^), puis Entree.
echo.
set /p PROJECT=Dossier Roomly :
set "PROJECT=%PROJECT:"=%"
if "%PROJECT%"=="" (
    color 0C
    echo [ERREUR] Dossier non fourni. Relancez et glissez le dossier.
    pause
    exit /b 1
)
if not exist "%PROJECT%\package.json" (
    color 0C
    echo [ERREUR] package.json introuvable dans "%PROJECT%".
    echo         Verifiez que vous avez bien glisse le DOSSIER Roomly
    echo         ^(celui qui contient start.bat^), pas un autre dossier.
    pause
    exit /b 1
)

echo.
echo [1/4] Sauvegarde complete de votre version actuelle...
set "BACKUP=%PROJECT%\_sauvegarde_avant_MJ"
robocopy "%PROJECT%" "%BACKUP%" /E /XD node_modules .next _sauvegarde_avant_MJ /NFL /NDL /NJH /NJS >nul
echo       Sauvegarde disponible dans : %BACKUP%

echo [2/4] Remplacement des fichiers par les versions corrigees...
robocopy "%~dp0maj" "%PROJECT%" /E /R:1 /W:1 /NFL /NDL /NJH >nul
if errorlevel 8 (
    color 0C
    echo [ERREUR] La copie des fichiers a echoue.
    pause
    exit /b 1
)
echo       Fichiers remplaces.

echo [3/4] Dependances + regeneration d'un NOUVELLE cle de session unique...
pushd "%PROJECT%"
call npm install --no-audit --no-fund
if errorlevel 1 (
    color 0C
    echo [ERREUR] npm install a echoue — verifiez votre connexion internet.
    popd
    pause
    exit /b 1
)
call npm run generate-secret

echo [4/4] Recompilation de l'application ^(1 a 3 minutes^)...
call npm run build
if errorlevel 1 (
    color 0C
    echo [ERREUR] La compilation a echoue.
    echo         Restaurez l'ancienne version depuis : %BACKUP%
    popd
    pause
    exit /b 1
)
popd

color 0A
echo.
echo ==================================================================
echo    MISE A JOUR TERMINEE AVEC SUCCES !
echo ==================================================================
echo.
echo   - Votre base de donnees et vos donnees : INTACTES.
echo   - Les sessions ouvertes sont deconnectees ^(nouveau secret^) :
echo     reconnectez-vous avec vos comptes habituels.
echo   - Ancienne version conservee dans : _sauvegarde_avant_MJ
echo.
echo   PROCHAINE ETAPE : double-cliquez sur start.bat
echo ==================================================================
echo.
pause
