#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
if [ -x "./mvnw" ]; then
  ./mvnw spring-boot:run "$@"
else
  mvn spring-boot:run "$@"
fi
