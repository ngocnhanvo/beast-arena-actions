#!/usr/bin/env python3
"""Resolve the latest owner-requested, validated sprite source for CI pushes.

A future CI change MUST NOT silently redeploy the stale legacy SHA pin.
One-file release_requests commits remain the only trigger for a NEW art release.
Public code pushes may rebuild the most recently approved source; neither
scripts nor logs export any PRIVATE artwork or credentials.
"""
import argparse
import os
import re
import subprocess
from pathlib import Path

from release_request_gate import validate_request, verify_reachable_on_private_main

SHA_RE = re.compile(r"[0-9a-f]{40}\Z")


def git(root, *args):
    result = subprocess.run(
        ["git", "-C", str(root), *args], capture_output=True,
        text=True, check=True)
    return result.stdout.strip()


def resolve(root, verify_private=False, token=""):
    root = Path(root).resolve()
    # Complete Git history is required (checkout fetch-depth: 0). This query
    # only inspects ADDED release requests; documentation-only follow-ups and
    # later edits cannot accidentally change which art was approved.
    sha = git(root, "log", "-1", "--diff-filter=A", "--format=%H", "--",
              "release_requests")
    if not sha:
        # Bootstrap compatibility only, before the first release request.
        fallback = (root / "ci" / "sprite-release-source.sha").read_text().strip()
        if not SHA_RE.fullmatch(fallback):
            raise ValueError("Bootstrap private source SHA is invalid")
        return fallback
    added = git(root, "diff-tree", "--no-commit-id", "--name-only",
                "--diff-filter=A", "-r", sha, "--", "release_requests")
    names = [x for x in added.splitlines() if x.strip()]
    if len(names) != 1:
        raise ValueError("Latest owner release commit must ADD exactly one request")
    result = validate_request(root, names[0])
    if verify_private:
        verify_reachable_on_private_main(result["sha"], token)
    return result["sha"]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--repo-root", default=".")
    parser.add_argument("--verify-private-main", action="store_true")
    args = parser.parse_args()
    try:
        print(resolve(args.repo_root, args.verify_private_main,
                      os.environ.get("BEAST_ARENA_READ_TOKEN", "")))
    except (ValueError, OSError, subprocess.CalledProcessError) as exc:
        parser.exit(2, "LATEST_APPROVED_SPRITE_SOURCE_FAIL: " + str(exc) + "\n")


if __name__ == "__main__":
    main()
