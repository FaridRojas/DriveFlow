#!/usr/bin/env bash
set -euo pipefail
tag="${DF_TAG:-$(git rev-parse HEAD)}"
mkdir -p reports
# Preserve every report even when another scan finds a blocking issue.
trivy image --format json -o reports/postgres-historico.json postgres:17.10-alpine
result=0
trivy fs --scanners vuln,secret --severity HIGH,CRITICAL --exit-code 1 --format json -o reports/repositorio.json . || result=1
for entry in "postgres-demo driveflow/postgres:17.12-local" "app-demo driveflow:$tag-demo"; do
  read -r name image <<<"$entry"
  trivy image --scanners vuln,secret --severity HIGH,CRITICAL --exit-code 1 --format json -o "reports/$name.json" "$image" || result=1
done
trivy image --format cyclonedx -o reports/sbom.json "driveflow:$tag-demo"
exit "$result"
