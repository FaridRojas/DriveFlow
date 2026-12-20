#!/usr/bin/env bash
# Negative check against the exact promotion script from an idle, approved Jenkins checkout.
set -euo pipefail
cd "$HOME/jenkins/workspace/DriveFlow"
sha=$(git rev-parse HEAD)
test "$sha" = "$(git rev-parse refs/remotes/origin/codex/driveflow)"
test "$sha" = "$(cat "$HOME/.local/share/driveflow-demo/current")"
active() { docker inspect --format '{{.Image}} {{.Id}}' driveflow-approved-app-1; }
before=$(active)
test "${before%% *}" = "$(docker image inspect --format '{{.Id}}' "driveflow:$sha-demo")"
test "${before%% *}" = "$(cat reports/image-id.txt)"
trial=$(mktemp -d "$PWD/build/rejection.XXXXXXXX")
mkdir -p "$trial/build/candidate/infra" "$trial/reports"
script="$trial/build/candidate/infra/local-demo.sh"
trap 'rm -f -- "$script" "$trial/reports/image-id.txt"; rmdir "$trial/build/candidate/infra" "$trial/build/candidate" "$trial/build" "$trial/reports" "$trial"' EXIT
cp build/candidate/infra/local-demo.sh "$script"
# The test contains no Compose definition and no DB scripts. Even a broken guard cannot launch Compose.
printf "sha256:%064d\n" 0 >"$trial/reports/image-id.txt"
set +e
bash "$script" deploy
result=$?
set -e
test "$result" = 1
test "$before" = "$(active)"
echo "Rejected test image ID, rc=$result. Same running image and container: $before"
