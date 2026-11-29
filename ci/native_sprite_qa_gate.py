#!/usr/bin/env python3
"""Fail-closed native-only QA request; NEVER publishes assets or Pages."""
import argparse
import json
import os
import re
from pathlib import Path
from release_request_gate import verify_reachable_on_private_main

NAME = re.compile(r"qa_requests/([0-9]{8})-([0-9a-f]{8})-([a-z0-9-]{4,48})\.json\Z")
SHA = re.compile(r"[0-9a-f]{40}\Z")
FIELDS = {"schema_version", "private_source_sha", "qa_scope"}
QA_SCOPE = "LOW_FPS_NATIVE_NONDEPLOY"


def validate(root, relative):
    root = Path(root).resolve()
    relative = Path(relative)
    match = NAME.fullmatch(relative.as_posix())
    if match is None or relative.is_absolute():
        raise ValueError("expected one qa_requests/YYYYMMDD-SHA8-name.json")
    file = root / relative
    if file.is_symlink() or not file.is_file() or root not in file.resolve().parents:
        raise ValueError("QA file missing, symlinked or outside trusted checkout")
    value = json.loads(file.read_text(encoding="utf-8"))
    if not isinstance(value, dict) or set(value) != FIELDS:
        raise ValueError("QA request must contain exactly three known keys")
    if type(value["schema_version"]) is not int or value["schema_version"] != 1:
        raise ValueError("unsupported QA schema")
    sha = value["private_source_sha"]
    if not isinstance(sha, str) or not SHA.fullmatch(sha):
        raise ValueError("QA source SHA must be full 40 lowercase hex")
    if sha[:8] != match.group(2):
        raise ValueError("QA filename source SHA prefix mismatch")
    if value["qa_scope"] != QA_SCOPE:
        raise ValueError("no deployment, source mutation or release allowed in native QA")
    return sha


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--request", required=True)
    parser.add_argument("--repo-root", default=".")
    parser.add_argument("--verify-private-main", action="store_true")
    parser.add_argument("--github-output", default="")
    args = parser.parse_args()
    try:
        sha = validate(args.repo_root, args.request)
        if args.verify_private_main:
            verify_reachable_on_private_main(
                sha, os.environ.get("BEAST_ARENA_READ_TOKEN", ""))
        if args.github_output:
            with open(args.github_output, "a", encoding="utf-8") as f:
                f.write("sha=" + sha + "\n")
                # Explicit QA-only filename opt-in for same-runner A/B.
                # Never changes source scope or adds deployment authority.
                slug = NAME.fullmatch(Path(args.request).as_posix()).group(3)
                f.write("benchmark=" + str(slug.startswith("benchmark-")).lower() + "\n")
        print("NATIVE_SPRITE_QA_REQUEST_PASS: source_sha=" + sha
              + " scope=" + QA_SCOPE)
    except (ValueError, OSError, KeyError, TypeError, json.JSONDecodeError) as err:
        parser.exit(2, "NATIVE_SPRITE_QA_REQUEST_FAIL: " + str(err) + "\n")


if __name__ == "__main__":
    main()
