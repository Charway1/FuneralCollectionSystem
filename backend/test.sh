#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
if [ -x "./mvnw" ]; then
  ./mvnw test "$@"
else
  mvn test "$@"
fi
