"""Install the developer push guard in the Git directory shared by all worktrees."""
from pathlib import Path
import os
import subprocess
import sys


def install():
    configured = subprocess.run(["git", "config", "--get", "core.hooksPath"], capture_output=True, text=True)
    if configured.returncode == 0:
        sys.exit("Existing core.hooksPath: " + configured.stdout.strip() +
                 ". Keep that configuration and integrate .githooks/pre-push into its shared pre-push hook.")
    if configured.returncode != 1:
        sys.exit(configured.stderr)
    common = Path(subprocess.check_output(["git", "rev-parse", "--git-common-dir"], text=True).strip()).resolve()
    target = common / "hooks" / "pre-push"
    target.parent.mkdir(parents=True, exist_ok=True)
    source = (Path(__file__).resolve().parents[1] / ".githooks/pre-push").read_bytes()
    # Git for Windows may check out CRLF. The installed shebang must be portable.
    source = source.replace(b"\r\n", b"\n")
    try:
        with target.open("xb") as hook:
            hook.write(source)
    except FileExistsError:
        if target.is_symlink() or target.read_bytes() != source:
            sys.exit(f"Existing hook preserved at {target}. Integrate .githooks/pre-push there.")
    os.chmod(target, target.stat().st_mode | 0o111)
    print(f"All worktrees use {target}")


if __name__ == "__main__":
    install()
