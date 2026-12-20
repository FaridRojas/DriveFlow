#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export NG_CLI_ANALYTICS=false
test "$(docker version --format '{{.Server.Version}}')" = 29.7.1
test "$(docker compose version --short)" = 5.2.0
java -version 2>&1 | grep -F '21.0.12+8'
trivy version | grep -F 'Version: 0.72.0'
test "$(df -Pk . | awk 'END {print $4}')" -gt 2097152
echo '497c8c2a7e5031f6aa847f88104aa80a93532ec32ee17bdb8d1d2f67a194a9c7  backend/gradle/wrapper/gradle-wrapper.jar' | sha256sum -c -
cmp frontend/package-lock.json infra/candidate/package-lock.json
cmp backend/gradle.lockfile infra/candidate/gradle.lockfile
export DF_TESTCONTAINERS=true
export DOCKER_HOST=unix:///var/run/docker.sock
(cd infra/a11y && npm ci --ignore-scripts --no-audit --no-fund)
(cd frontend && npm ci --no-audit --no-fund && npm test -- --configuration=ci --coverage --coverage-reporters=lcov --coverage-reporters=text && npm run build)
(cd backend && bash gradlew -Pcandidate --max-workers=2 clean check jacocoTestReport bootJar)
python3 infra/coverage.py
