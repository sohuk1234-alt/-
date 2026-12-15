"""Exercise real pre-push dispatch from a second worktree, using a disposable bare remote."""
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

INSTALLER = Path(__file__).resolve().parents[1] / "tools/install_hooks.py"


def git(cwd, *args, check=True):
    return subprocess.run(["git", *args], cwd=cwd, check=check, capture_output=True, text=True)


with TemporaryDirectory() as tmp:
    directory = Path(tmp)
    stage = directory / "staging"
    main = directory / "main"
    remote = directory / "remote.git"
    git(directory, "init", "-b", "staging", str(stage))
    git(directory, "init", "--bare", str(remote))
    git(stage, "-c", "user.name=Fixture", "-c", "user.email=test@example.invalid",
        "commit", "--allow-empty", "-m", "synthetic baseline")
    git(stage, "worktree", "add", "-b", "main", str(main))
    subprocess.run([sys.executable, str(INSTALLER)], cwd=stage, check=True)
    for ref in ("main", "release", "feature/smoke", "fix/smoke", "staging"):
        run = git(main, "push", "--dry-run", str(remote), "HEAD:refs/heads/" + ref, check=False)
        if ref in ("main", "release"):
            assert run.returncode and "Protected destination" in run.stderr, run.stderr
        else:
            assert run.returncode == 0, run.stderr
    assert not git(remote, "for-each-ref").stdout
    print("Five dry-run pushes from the production worktree: passed")
