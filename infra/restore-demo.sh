#!/usr/bin/env bash
# Only a temporary Compose project created by ci-demo.sh may run this exercise.
set -euo pipefail
[[ "$COMPOSE_PROJECT_NAME" = "driveflow-ci-${BUILD_NUMBER:?}" ]]
db() { docker compose exec -T postgres "$@"; }
target="df_restore_${BUILD_NUMBER}"
started=$SECONDS
db createdb -U driveflow "$target"
db pg_dump -U driveflow -Fc driveflow | db pg_restore -U driveflow --exit-on-error --single-transaction -d "$target"
snapshot() {
  db psql -XAt -U driveflow -d "$1" -v ON_ERROR_STOP=1 <<'SQL'
select count(*) from app_user;
select count(*) from booking;
select kind,sum(completed),sum(reserved),sum(available) from v_enrollment_hours group by kind order by kind;
select version,checksum,success from flyway_schema_history order by installed_rank;
select count(*) from (select id from calendar_event where kind='PRACTICE' and status='PLANNED' except select event_id from booking where status='BOOKED') orphan;
select count(*) from v_enrollment_hours where available<0;
SQL
}
original=$(snapshot driveflow)
copy=$(snapshot "$target")
test -n "$copy" && [[ "$copy" = "$original" ]] || exit 1
[[ "$(tail -n 2 <<<"$copy")" = $'0\n0' ]]
elapsed=$((SECONDS-started))
test "$elapsed" -lt 900
echo "$copy"
echo "Restored $target and checked balances in ${elapsed}s"
