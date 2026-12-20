#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export NG_CLI_ANALYTICS=false
export DF_TESTCONTAINERS=true
export DOCKER_HOST=unix:///var/run/docker.sock
(cd frontend && npm ci --no-audit --no-fund && npm test -- --coverage --coverage-reporters=lcov --coverage-reporters=text && npm run build)
(cd backend && bash gradlew -Pcandidate --max-workers=2 clean check jacocoTestReport bootJar)
python3 infra/coverage.py
