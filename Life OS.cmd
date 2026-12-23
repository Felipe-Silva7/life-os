@echo off
title Life OS
cd /d "%~dp0"
where node >nul 2>nul || (echo O Life OS precisa do Node.js 24 ou mais novo: https://nodejs.org & pause & exit /b 1)
node -e "process.exit(+process.versions.node.split(String.fromCharCode(46))[0] >= 24 ? 0 : 1)" || (echo Atualize o Node.js para a versao 24 ou mais nova: https://nodejs.org & pause & exit /b 1)
if not exist node_modules (echo Preparando o Life OS pela primeira vez... & call npm install || (pause & exit /b 1))
if not exist dist\index.html (echo Montando o aplicativo... & call npm run build || (pause & exit /b 1))
start "Life OS" /min cmd /c "node server\index.ts --open || pause"
