#!/usr/bin/env python3
"""One-command, fail-closed handoff of an OWNER-approved Private sprite SHA.

A local authorized git push of ONE new release_requests/*.json starts the
existing Public one-file release workflow. Never push using the Actions
GITHUB_TOKEN: GitHub does not trigger follow-up push workflows from it.
No source sprites, Private files, credentials, or new assets go in PUBLIC.
"""
import argparse
import json
import os
import re
import subprocess
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from release_request_gate import validate_request, verify_reachable_on_private_main

SHA = re.compile(r"[0-9a-f]{40}\Z")
SLUG = re.compile(r"[a-z0-9][a-z0-9-]{2,46}[a-z0-9]\Z")
OWNER_SCOPE = "OWNER_REQUESTED_INGAME_REVIEW"


def git(root, *args):
    result = subprocess.run(["git", "-C", str(root), *args],
                            capture_output=True, text=True, check=True)
    return result.stdout.strip()


def make_request(sha, slug, owner_request, day=None):
    """Pure request schema; same gate must accept it, no guessed approvals."""
    if not isinstance(sha, str) or not SHA.fullmatch(sha):
        raise ValueError("Private SHA must be exactly 40 lowercase hex characters")
    if not isinstance(slug, str) or not SLUG.fullmatch(slug):
        raise ValueError("slug must be 4..48 lowercase ASCII letters/digits/dashes")
    if (not isinstance(owner_request, str) or
            not 8 <= len(owner_request) <= 300 or
            any(c in owner_request for c in "\r\n\x00")):
        raise ValueError("owner request must be 8..300 single-line characters")
    if day is None:
        day = datetime.now(ZoneInfo("Asia/Ho_Chi_Minh")).strftime("%Y%m%d")
    if not re.fullmatch(r"[0-9]{8}", day):
        raise ValueError("day must be YYYYMMDD")
    path = f"release_requests/{day}-{sha[:8]}-{slug}.json"
    body = {
        "schema_version": 1, "private_source_sha": sha,
        "approval_scope": OWNER_SCOPE, "owner_request": owner_request,
    }
    return path, json.dumps(body, ensure_ascii=False, indent=2) + "\n"


def ensure_safe_git_checkout(root, prepared_path=None):
    """Only a clean main OR our exact prewritten untracked request is allowed.

    The original --write followed by --push was accidentally impossible:
    --write creates an untracked file and the old clean-tree check rejected it.
    Never permit ANY other dirty or staged path in the one-file release commit.
    """
    if git(root, "symbolic-ref", "--quiet", "--short", "HEAD") != "main":
        raise ValueError("release must start from local main, not an agent/draft branch")
    dirty = git(root, "status", "--porcelain", "--untracked-files=all").splitlines()
    allowed = "?? " + prepared_path if prepared_path else None
    if dirty and (len(dirty) != 1 or dirty[0] != allowed):
        raise ValueError("Public working tree must be clean except the exact prepared request")
    git(root, "fetch", "--quiet", "origin", "main")
    if git(root, "rev-parse", "HEAD") != git(root, "rev-parse", "refs/remotes/origin/main"):
        raise ValueError("local main differs from origin/main; sync without force-push")
    if git(root, "diff", "--cached", "--name-only"):
        raise ValueError("index must have no previously staged changes")


def deliver(root, sha, slug, owner_request, *, owner_confirmed=False,
            write=False, push=False, allow_redeploy=False, day=None,
            private_token="", verify_private=verify_reachable_on_private_main):
    root = Path(root).resolve()
    path, payload = make_request(sha, slug, owner_request, day)
    if not root.is_dir():
        raise ValueError("Public checkout directory missing")
    if not write and not push:
        return {"status": "DRY_RUN_NOT_DEPLOYED", "path": path, "sha": sha}
    if not owner_confirmed:
        raise ValueError("explicit --owner-confirmed is mandatory for writing/releasing")
    requests = root / "release_requests"
    if not requests.is_dir():
        raise ValueError("release_requests directory missing")
    file = root / path
    prepared = file.exists() or file.is_symlink()
    if prepared:
        # A valid --write artifact may be reused by --push, but never a
        # symlink, tampered payload, or unexpected pre-existing request.
        if not push:
            raise ValueError("source SHA already has a release request; path already exists")
        if file.is_symlink() or file.read_text(encoding="utf-8") != payload:
            raise ValueError("prepared request differs from exact owner-approved payload")
    if push:
        # Check the *only* permitted untracked path before network actions.
        # Source verification and origin/main parity precede git add/commit.
        ensure_safe_git_checkout(root, prepared_path=path if prepared else None)
        if not private_token:
            raise ValueError("BEAST_ARENA_READ_TOKEN required to verify Private/main before push")
        verify_private(sha, private_token)
    # Do not repeatedly publish the same unchanged art merely to test CI.
    if not allow_redeploy:
        for prior in requests.glob("*.json"):
            if prepared and prior == file:
                continue  # The exact prewritten request is NOT a prior release.
            try:
                if json.loads(prior.read_text(encoding="utf-8")).get("private_source_sha") == sha:
                    raise ValueError("source SHA already has a release request; no duplicate deploy")
            except json.JSONDecodeError as exc:
                raise ValueError("existing request is invalid JSON: " + prior.name) from exc
    if not prepared:
        with file.open("x", encoding="utf-8") as out:
            out.write(payload)
    try:
        validated = validate_request(root, path)
        if validated["sha"] != sha:
            raise ValueError("request roundtrip changed source SHA")
        if push:
            git(root, "add", "--", path)
            if git(root, "diff", "--cached", "--name-status") != "A\t" + path:
                raise ValueError("release commit must add only this request")
            git(root, "commit", "-m", f"release: owner-approved sprite {sha[:8]} {slug}")
            # No force, no retry. If network acknowledgement is ambiguous,
            # inspect origin/main + Actions before trying anything again.
            git(root, "push", "origin", "HEAD:refs/heads/main")
            return {"status": "PUSHED_PENDING_GITHUB_ACTIONS", "path": path, "sha": sha,
                    "public_commit": git(root, "rev-parse", "HEAD")}
        return {"status": "PREPARED_NOT_DEPLOYED", "path": path, "sha": sha}
    except Exception:
        # Do NOT delete a possibly committed/pushed request or auto-retry:
        # the original GitHub push may already have triggered an action.
        raise


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo-root", default=".")
    parser.add_argument("--source-sha", required=True)
    parser.add_argument("--slug", required=True)
    parser.add_argument("--owner-request", required=True)
    parser.add_argument("--owner-confirmed", action="store_true",
                        help="actual owner explicitly approved IN-GAME REVIEW")
    parser.add_argument("--write", action="store_true",
                        help="prepare JSON locally, do not commit/push; same arguments may later be used with --push")
    parser.add_argument("--push", action="store_true",
                        help="one-file commit + push via authorized local git identity")
    parser.add_argument("--allow-redeploy", action="store_true",
                        help="explicit repeat of same already-requested SHA")
    parser.add_argument("--wait", action="store_true",
                        help="after an authorized --push, watch exact parent+child through Pages/Chrome")
    parser.add_argument("--wait-timeout-seconds", type=int, default=1020)
    args = parser.parse_args()
    if args.wait and not args.push:
        parser.error("--wait is only valid with --push; use the separate read-only watch script to resume")
    try:
        report = deliver(args.repo_root, args.source_sha, args.slug,
                         args.owner_request, owner_confirmed=args.owner_confirmed,
                         write=args.write, push=args.push,
                         allow_redeploy=args.allow_redeploy,
                         private_token=os.environ.get("BEAST_ARENA_READ_TOKEN", ""))
    except (ValueError, OSError, subprocess.CalledProcessError) as exc:
        parser.exit(2, "PREPARE_APPROVED_SPRITE_RELEASE_FAIL: "
                    + str(exc) + "\nDo not retry a possibly accepted git push; inspect origin/main and GitHub Actions.\n")
    # Print the immutable PUBLIC commit FIRST: a dropped network connection
    # during watch can be safely resumed without issuing another git push.
    print(json.dumps(report, ensure_ascii=False, sort_keys=True), flush=True)
    if args.wait:
        from watch_approved_sprite_release import watch_release
        try:
            proof = watch_release(
                report["public_commit"], args.source_sha,
                token=os.environ.get("GH_TOKEN") or os.environ.get("BEAST_ARENA_READ_TOKEN", ""),
                timeout_seconds=args.wait_timeout_seconds)
        except (ValueError, RuntimeError, TimeoutError, TypeError, KeyError) as exc:
            parser.exit(2, "APPROVED_SPRITE_RELEASE_WATCH_FAIL_AFTER_PUSH: " + str(exc)
                        + "\nAlready pushed: use ci/watch_approved_sprite_release.py with the printed commit SHA. NEVER auto-push again.\n")
        print(json.dumps(proof, ensure_ascii=False, sort_keys=True), flush=True)


if __name__ == "__main__":
    main()
