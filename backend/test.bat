@echo off
cd /d %~dp0
IF EXIST "%~dp0mvnw.cmd" (
  "%~dp0mvnw.cmd" test
) ELSE (
  mvn test
)
