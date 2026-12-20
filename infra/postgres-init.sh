#!/bin/sh
set -eu
export DF_RUNTIME_PASSWORD="$(cat /run/secrets/app_password)"
psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -f /opt/df/runtime-role.sql
