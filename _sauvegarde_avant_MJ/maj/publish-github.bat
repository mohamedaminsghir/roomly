@echo off
setlocal enabledelayedexpansion
title Roomly - Publication sur GitHub
color 0B

echo ==================================================================
echo    ROOMLY - Publication du projet sur GitHub
echo ==================================================================
echo.
echo Ce script va :
echo   1. Verifier que Git est installe
echo   2. Configurer votre identite Git (nom + e-mail)
echo   3. Creer le depot local et le premier commit
echo   4. Pousser le projet vers votre depot GitHub
echo.
echo AVANT de continuer, preparez :
echo   - votre compte GitHub (github.com) deja cree ;
echo   - un depot VIDE cree sur GitHub nomme "roomly" ;
echo   - l'URL du depot (bouton vert "Code" puis copier
echo     l'adresse qui ressemble a :
echo     https://github.com/VOTRE-UTILISATEUR/roomly.git)
echo.
pause

where git >nul 2>nul
if %errorlevel% neq 0 (
    color 0C
    echo.
    echo [ERREUR] Git n'est pas installe.
    echo Telechargez-le ici : https://git-scm.com/download/win
    echo Installez-le avec les options par defaut, puis relancez ce script.
    pause
    exit /b 1
)
echo [1/5] Git detecte :
git --version
echo.

REM --- Identite Git ---------------------------------------------------
for /f "delims=" %%u in ('git config --global user.name') do set GITNAME=%%u
for /f "delims=" %%e in ('git config --global user.email') do set GITEMAIL=%%e

if "!GITNAME!"=="" (
    set /p GITNAME=Votre nom complet (ex: Amine Bennani) :
)
if "!GITEMAIL!"=="" (
    set /p GITEMAIL=Votre e-mail GitHub (ex: amine.bennani@gmail.com) :
)
git config --global user.name "!GITNAME!"
git config --global user.email "!GITEMAIL!"
echo [2/5] Identite configuree : !GITNAME! ^<!GITEMAIL!^>
echo.

REM --- Depot local ----------------------------------------------------
if not exist ".git" (
    git init -b main
) else (
    echo [INFO] Depot local deja present — reutilisation.
)

REM --- Garde-fous : jamais de secrets dans le depot -------------------
git rm --cached .env -r --quiet 2>nul
git rm --cached prisma/roomly.db --quiet 2>nul
git rm --cached prisma/roomly.db-journal --quiet 2>nul

echo [3/5] Ajout des fichiers...
git add -A
echo.
echo   Fichiers pris en compte :
for /f "tokens=1 delims= " %%c in ('git status --porcelain ^| find /c /v ""') do set COUNT=%%c
echo   !COUNT! elements. Les fichiers .env, bases .db et node_modules
echo   sont automatiquement EXCLUS par .gitignore.
echo.

echo [4/5] Premier commit...
git commit -m "feat: Roomly — plateforme de reservation de salles (Next.js 15, React 19, Prisma, RBAC JWT, i18n FR/AR RTL, tests Vitest, CI)"
if %errorlevel% neq 0 (
    color 0C
    echo [ERREUR] Le commit a echoue.
    pause
    exit /b 1
)
echo.

set /p REPO=Collez ici l'URL de votre depot GitHub :
if "!REPO!"=="" (
    color 0C
    echo [ERREUR] URL vide — relancez le script avec l'URL du depot.
    pause
    exit /b 1
)

echo [5/5] Envoi vers GitHub (une fenetre de connexion peut s'ouvrir)...
git remote remove origin 2>nul
git remote add origin "!REPO!"
git push -u origin main
if %errorlevel% neq 0 (
    color 0E
    echo.
    echo --------------------------------------------------------------
    echo  La commande push a echoue. Causes possibles :
    echo   1. URL du depot incorrecte (verifiez sur GitHub).
    echo   2. Authentification : utilisez le navigateur qui s'ouvre
    echo      (Git Credential Manager) ou un Personal Access Token.
    echo      Aide : https://docs.github.com/authentication
    echo   3. Le depot n'est pas vide ? Utilisez :
    echo      git push -u origin main --force
    echo --------------------------------------------------------------
    pause
    exit /b 1
)

color 0A
echo.
echo ==================================================================
echo    PUBLICATION TERMINEE !
echo ==================================================================
echo.
echo  Rafraichissez la page GitHub de votre depot :
echo  vous verrez le code, le README et le badge CI (dans ~1 min).
echo.
pause
