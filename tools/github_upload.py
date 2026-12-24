import base64
import json
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPO = "rararararabbit/Master_Study"
BRANCH = "main"
MESSAGE = "Deploy Master Study learning app"


def api(method, path, payload=None):
    command = ["gh", "api", f"repos/{REPO}{path}", "-X", method]
    if payload is not None:
        with tempfile.NamedTemporaryFile(mode="w", suffix=".json", encoding="utf-8", delete=False) as file:
            json.dump(payload, file, ensure_ascii=False)
            file.flush()
            command.extend(["--input", file.name])
            try:
                output = subprocess.check_output(command, text=True)
            finally:
                Path(file.name).unlink()
    else:
        output = subprocess.check_output(command, text=True)
    return json.loads(output)


def main():
    head = api("GET", "/git/ref/heads/main")["object"]["sha"]
    tree = []
    for path in sorted(ROOT.rglob("*")):
        if not path.is_file():
            continue
        relative = path.relative_to(ROOT).as_posix()
        if relative.startswith(".git/") or "/.git/" in relative or relative.startswith("node_modules/"):
            continue
        content = base64.b64encode(path.read_bytes()).decode("ascii")
        blob = api("POST", "/git/blobs", {"content": content, "encoding": "base64"})
        tree.append({"path": relative, "mode": "100644", "type": "blob", "sha": blob["sha"]})
        print(f"Uploaded {relative}")
    tree_sha = api("POST", "/git/trees", {"tree": tree})["sha"]
    commit_sha = api("POST", "/git/commits", {"message": MESSAGE, "tree": tree_sha, "parents": [head]})["sha"]
    api("PATCH", "/git/refs/heads/main", {"sha": commit_sha, "force": False})
    print(f"Updated {REPO}@{BRANCH}: {commit_sha}")


if __name__ == "__main__":
    main()
