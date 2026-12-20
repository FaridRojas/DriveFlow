#!/usr/bin/env bash
set -euo pipefail
export DF_TAG="$(git rev-parse HEAD)" DF_HOST_PORT=18445
export COMPOSE_FILE=compose.yaml:compose.demo.yaml
export COMPOSE_PROJECT_NAME="driveflow-ci-${BUILD_NUMBER:?}"
runtime="$(mktemp -d)"
trap 'docker compose down --volumes; rm -f "$runtime"/{db,app,demo,demo.p12,demo.crt}; rmdir "$runtime"' EXIT
umask 077
export DF_APP_SECRET="$runtime/app" DF_DB_SECRET="$runtime/db" DF_DEMO_SECRET="$runtime/demo" DF_TLS_STORE="$runtime/demo.p12" DF_TLS_CERT="$runtime/demo.crt"
openssl rand -hex 32 | tr -d '\n' >"$DF_APP_SECRET"
openssl rand -hex 32 | tr -d '\n' >"$DF_DB_SECRET"
openssl rand -hex 32 | tr -d '\n' >"$DF_DEMO_SECRET"
keytool -genkeypair -storetype PKCS12 -keystore "$DF_TLS_STORE" -storepass:file "$DF_DB_SECRET" -alias driveflow -keyalg RSA -dname CN=localhost -ext SAN=dns:localhost
keytool -exportcert -rfc -keystore "$DF_TLS_STORE" -storepass:file "$DF_DB_SECRET" -alias driveflow -file "$DF_TLS_CERT"
chmod 444 "$runtime"/*
# The non-root postgres UID must be able to read the public initialization scripts.
chmod a+r infra/postgres-init.sh infra/runtime-role.sql
docker compose up --wait --wait-timeout 180 --no-build
export NODE_EXTRA_CA_CERTS="$DF_TLS_CERT" DF_DEMO_PASSWORD="$(cat "$DF_DEMO_SECRET")" DF_ORIGIN=https://localhost:18445
node infra/smoke.mjs
node infra/test-race.mjs
node infra/test-service.mjs
node infra/test-contention.mjs
export DF_CAPTURE_DIR="$PWD/evidence"
mkdir -p "$DF_CAPTURE_DIR"
(cd frontend && npm run e2e && node check-live.mjs)
(cd frontend && node check-accessibility.mjs) | tee evidence/accessibility.txt
(cd frontend && node check-windows.mjs) | tee evidence/windows.txt
bash infra/restore-demo.sh | tee evidence/restore.txt
