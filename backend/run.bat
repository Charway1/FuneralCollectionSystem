@echo off
cd /d %~dp0
IF EXIST "%~dp0mvnw.cmd" (
  "%~dp0mvnw.cmd" spring-boot:run
) ELSE (
  mvn spring-boot:run
)
