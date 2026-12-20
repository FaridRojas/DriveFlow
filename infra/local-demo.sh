#!/usr/bin/env bash
# Operate only the persistent DriveFlow Compose project on this host.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
runtime="$HOME/.local/share/driveflow-demo"
install -d -m 700 "$runtime"
export DF_HOST_PORT=18446 COMPOSE_PROJECT_NAME=driveflow-approved
export COMPOSE_FILE=compose.yaml:compose.demo.yaml
export DF_APP_SECRET="$runtime/app" DF_DB_SECRET="$runtime/db" DF_DEMO_SECRET="$runtime/demo"
export DF_TLS_STORE="$runtime/demo.p12" DF_TLS_CERT="$runtime/demo.crt"
export DF_INIT_DIR="$runtime"
export DF_ORIGIN="https://127.0.0.1:$DF_HOST_PORT" NODE_EXTRA_CA_CERTS="$DF_TLS_CERT"
mode="${1:-status}"
previous=''
if [[ -f "$runtime/current" ]]; then previous=$(cat "$runtime/current"); fi
export DF_TAG="${previous:-uninstalled}"
case "$mode" in
  status) docker compose ps; exit ;;
  stop) docker compose stop; exit ;;
  start) test -n "$previous"; docker compose up --wait --no-build; exit ;;
  deploy) ;;
  *) echo 'Uso: local-demo.sh deploy|start|stop|status' >&2; exit 2 ;;
esac
revision=$(git rev-parse HEAD)
[[ "$revision" = "$(git rev-parse refs/remotes/origin/codex/driveflow)" ]]
[[ "$(docker image inspect "driveflow:$revision-demo" --format '{{.Id}}')" = "$(cat ../../reports/image-id.txt)" ]]
if [[ ! -f "$runtime/current" ]]; then
  for file in "$DF_APP_SECRET" "$DF_DB_SECRET" "$DF_DEMO_SECRET"; do
    if [[ ! -f "$file" ]]; then openssl rand -hex 32 | tr -d '\n' > "$file"; fi
  done
  if [[ ! -f "$DF_TLS_STORE" ]]; then
    keytool -genkeypair -storetype PKCS12 -keystore "$DF_TLS_STORE" -storepass:file "$DF_DB_SECRET" -alias driveflow -keyalg RSA -validity 365 -dname CN=localhost -ext SAN=dns:localhost,ip:127.0.0.1
  fi
  keytool -exportcert -rfc -keystore "$DF_TLS_STORE" -storepass:file "$DF_DB_SECRET" -alias driveflow -file "$DF_TLS_CERT"
  # The private directory is traversable only by the runner. The container UIDs read these bind mounts.
  chmod 444 "$DF_APP_SECRET" "$DF_DB_SECRET" "$DF_DEMO_SECRET" "$DF_TLS_STORE" "$DF_TLS_CERT"
fi
install -m 444 infra/runtime-role.sql infra/postgres-init.sh "$runtime/"
schema() {
  docker compose exec -T postgres psql -XAt -U driveflow -d driveflow -v ON_ERROR_STOP=1 -c "select version,checksum,success from flyway_schema_history order by installed_rank"
}
if [[ -n "$previous" ]]; then
  docker compose up --wait --no-build postgres
  snapshot="$runtime/backup-$(date -u +%Y%m%dT%H%M%SZ).dump"
  docker compose exec -T postgres pg_dump -U driveflow -Fc driveflow > "$snapshot"
  docker compose exec -T postgres pg_restore -l < "$snapshot" >/dev/null
  echo "Copia privada validada $(basename "$snapshot") ($(stat -c %s "$snapshot") bytes)"
  before=$(schema)
fi
export DF_TAG="$revision"
verify() {
  docker compose up --wait --wait-timeout 180 --no-build || return 1
  curl --cacert "$DF_TLS_CERT" -fsS "$DF_ORIGIN/alumno/inicio" | grep -q '<app-root' || return 1
  # No synthetic sessions in the persistent database. Authenticated smoke runs in ci-demo.sh.
  curl --cacert "$DF_TLS_CERT" -fsS "$DF_ORIGIN/actuator/health" | grep -Eq '"status"[ ]*:[ ]*"UP"' || return 1
  [[ "$(curl --cacert "$DF_TLS_CERT" -sS -o /dev/null -w '%{http_code}' "$DF_ORIGIN/api/v1/me")" == 401 ]] || return 1
  docker compose exec -T postgres psql -XAtq -U driveflow -d driveflow -v ON_ERROR_STOP=1 -c "
    begin read only;
    set local role df_app;
    select count(*)>0 and min(available)>=0 from v_enrollment_hours;
    commit;" | grep -qx t
}
if ! verify; then
  docker compose stop app
  if [[ -n "$previous" && "$(schema)" = "$before" ]]; then
    export DF_TAG="$previous"
    docker compose up --wait --no-build app
  fi
  exit 1
fi
echo "$revision" > "$runtime/next"
mv "$runtime/next" "$runtime/current"
echo "Demo local verificada $DF_ORIGIN"

