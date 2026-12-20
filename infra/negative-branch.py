"""Create a local, deliberately red branch without switching HEAD or using the real index."""
import os
from pathlib import Path
import subprocess
import tempfile


def git(*args, data=None):
    return subprocess.check_output(["git", *args], env=env, input=data).decode().strip()


env = os.environ.copy()
if Path(git("rev-parse", "--show-toplevel")).resolve() != Path.cwd().resolve() or git(
    "branch", "--show-current"
) != "codex/driveflow":
    raise SystemExit("Usar desde la raíz de DriveFlow en codex/driveflow")
base = git("rev-parse", "HEAD")
branch = "codex/driveflow-negative-" + base[:10]
with tempfile.TemporaryDirectory(dir=".git") as folder:
    env["GIT_INDEX_FILE"] = str(Path(folder).resolve() / "index")
    git("read-tree", base)
    source = b"""package co.driveflow;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.fail;

class NegativeGateTest {
  @Test void deliberateFailure() {
    fail("DF_NEGATIVE_GATE");
  }
}
"""
    blob = git("hash-object", "-w", "--stdin", data=source)
    path = "backend/src/test/java/co/driveflow/NegativeGateTest.java"
    git("update-index", "--add", "--cacheinfo", "100644," + blob + "," + path)
    tree = git("write-tree")
    revision = git("commit-tree", tree, "-p", base, "-m", "P10 Control negativo aislado de JUnit")
    if git("diff", "--name-only", base, revision) != path:
        raise SystemExit("Cambios inesperados")
    git("branch", branch, revision)
    print(branch, revision)
