#!/usr/bin/env bash
# Run only the isolated local Jenkins control on DriveFlow-CI.
set -euo pipefail
exec 9>/run/lock/driveflow-pipeline.lock
flock -n 9
branch=${1:?branch}
[[ "$branch" =~ ^codex/driveflow-negative-[0-9a-f]{10}$ ]]
gitcmd=(runuser -u runner -- git)
repo=$(pwd)
sha=$("${gitcmd[@]}" rev-parse "refs/heads/$branch")
base=$("${gitcmd[@]}" rev-parse "$sha^")
[[ "$branch" == "codex/driveflow-negative-${base:0:10}" ]]
[[ "$("${gitcmd[@]}" diff --name-only "$base" "$sha")" == backend/src/test/java/co/driveflow/NegativeGateTest.java ]]
"${gitcmd[@]}" merge-base --is-ancestor "$base" refs/heads/codex/driveflow
dest=$(runuser -u runner -- mktemp -d /home/runner/df-negative.XXXXXXXX)
"${gitcmd[@]}" init -q -b "$branch" --bare "$dest/driveflow.git"
"${gitcmd[@]}" -C "$dest/driveflow.git" fetch -q --no-tags "$repo" "refs/heads/$branch:refs/heads/$branch"
touch "$dest/driveflow.git/git-daemon-export-ok"
setpriv --reuid=runner --regid=runner --init-groups git daemon --listen=127.0.0.1 --port=19419 --base-path="$dest" --strict-paths "$dest/driveflow.git" &
srv=$!
trap 'kill "$srv" 2>/dev/null || true; if [[ "$dest" =~ ^/home/runner/df-negative\.[[:alnum:]]{8}$ ]]; then runuser -u runner -- rm -rf -- "$dest"; fi' EXIT
sleep 1
kill -0 "$srv"
[[ "$(git ls-remote --heads git://127.0.0.1:19419/driveflow.git | cut -f1)" == "$sha" ]]
fingerprint() {
 docker inspect --format '{{.Id}} {{.Image}} {{.Config.Image}} {{.State.Health.Status}}' driveflow-approved-app-1
}
before=$(fingerprint)
echo "Before $before"
python3 - "$branch" "$sha" <<'PY'
import contextlib,io,runpy,sys,xml.etree.ElementTree as ET
branch,sha=sys.argv[1:]
sys.argv=["df-jenkins","status"]
with contextlib.redirect_stdout(io.StringIO()):
    helper=runpy.run_path("/usr/local/sbin/df-jenkins")
call=helper["call"]
name="DriveFlow-Negative-"+sha[:10]
job=ET.fromstring(call("job/DriveFlow/config.xml"))
remote=job.find(".//userRemoteConfigs/*/url")
assert remote.text=="git://127.0.0.1:19418/driveflow.git"
remote.text=remote.text.replace("19418","19419")
job.find(".//branches/*/name").text="*/"+branch
job.find("description").text="Control negativo local de JUnit "+sha
call("createItem?name="+name,ET.tostring(job,encoding="utf-8"))
result=helper["trigger"](name)
log=call("job/"+name+"/lastBuild/consoleText")
for line in log.splitlines():
    if any(word in line for word in ["Checking out Revision","NegativeGateTest","tests completed","skipped due","Finished:"]):
        print(line[:200])
assert result==1 and sha in log and "NegativeGateTest" in log and "1 failed" in log
assert 'Stage "Demo privada" skipped' in log and 'Finished: FAILURE' in log
PY
after=$(fingerprint)
echo "After $after"
[[ "$before" == "$after" ]]
