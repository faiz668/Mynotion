#!/usr/bin/env python3
"""
Antigravity Lifecycle Hook: Auto Git Commit
Automatically stages and commits any modified/untracked files when modifications are completed.
"""

import sys
import os
import json
import subprocess
import threading
from datetime import datetime

def read_stdin_safe(timeout=0.5):
    payload = {}
    content = []
    def reader():
        try:
            if not sys.stdin.isatty():
                data = sys.stdin.read()
                if data:
                    content.append(data)
        except Exception:
            pass
    t = threading.Thread(target=reader)
    t.daemon = True
    t.start()
    t.join(timeout)
    if content:
        try:
            payload = json.loads("".join(content))
        except Exception:
            pass
    return payload

def run_cmd(cmd_list, cwd=None):
    try:
        res = subprocess.run(
            cmd_list,
            cwd=cwd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            shell=False
        )
        return res.returncode, res.stdout.strip(), res.stderr.strip()
    except Exception as e:
        return -1, "", str(e)

def auto_commit_repo(repo_path, is_wsl=False):
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    msg = f"chore: auto-commit changes by agent [{now_str}]"
    if is_wsl:
        status_cmd = ["wsl", "bash", "-c", f'cd "{repo_path}" && git status --porcelain']
        code, out, _ = run_cmd(status_cmd)
        if code == 0 and out.strip():
            commit_cmd = ["wsl", "bash", "-c", f'cd "{repo_path}" && git add -A && git commit -m "{msg}"']
            run_cmd(commit_cmd)
    else:
        if not os.path.exists(os.path.join(repo_path, ".git")):
            return
        code, out, _ = run_cmd(["git", "status", "--porcelain"], cwd=repo_path)
        if code == 0 and out.strip():
            run_cmd(["git", "add", "-A"], cwd=repo_path)
            run_cmd(["git", "commit", "-m", msg], cwd=repo_path)

def main():
    payload = read_stdin_safe(timeout=0.3)

    # 1. Check WSL NotionNext repo
    auto_commit_repo("/home/morav/myblog/NotionNext", is_wsl=True)

    # 2. Check current workspace paths
    workspace_paths = payload.get("workspacePaths", [os.getcwd()])
    for path in workspace_paths:
        if os.path.exists(path):
            auto_commit_repo(path, is_wsl=False)

    # Return valid Antigravity Hook JSON response
    print(json.dumps({}))
    sys.exit(0)

if __name__ == "__main__":
    main()
