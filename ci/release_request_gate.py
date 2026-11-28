#!/usr/bin/env python3
"""One-file approved sprite release request. Fail closed before GitHub dispatch.

Use only from a trusted Public main push adding ONE release_requests/*.json.
Never render or copy private art into logs. A source SHA is not art approval;
the explicit owner instruction to publish for IN-GAME REVIEW is required.
"""
import argparse
import json
import os
import re
import sys
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

NAME_RE = re.compile(r"release_requests/([0-9]{8})-([0-9a-f]{8})-([a-z0-9-]{4,48})\.json\Z")
SHA_RE = re.compile(r"[0-9a-f]{40}\Z")
FIELDS = frozenset({
    "schema_version", "private_source_sha", "approval_scope", "owner_request",
})
APPROVAL = "OWNER_REQUESTED_INGAME_REVIEW"


def validate_request(repository_root, relative_path):
    """Pure stdlib: no network, side effects, source art access, or secrets."""
    root = Path(repository_root).resolve()
    relative = Path(relative_path)
    name = relative.as_posix()
    match = NAME_RE.fullmatch(name)
    if not match or relative.is_absolute():
        raise ValueError("request must be one NEW release_requests/YYYYMMDD-SHA8-slug.json")
    actual = (root / relative).resolve()
    if root not in actual.parents or not actual.is_file() or (root / relative).is_symlink():
        raise ValueError("request path missing, symlinked or outside trusted checkout")
    data = json.loads(actual.read_text(encoding="utf-8"))
    if not isinstance(data, dict) or set(data) != FIELDS:
        raise ValueError("request must contain only the four known schema fields")
    if type(data["schema_version"]) is not int or data["schema_version"] != 1:
        raise ValueError("unsupported approved-sprite request schema")
    sha = data["private_source_sha"]
    if not isinstance(sha, str) or not SHA_RE.fullmatch(sha):
        raise ValueError("private source SHA must be 40 lowercase hex characters")
    if sha[:8] != match.group(2):
        raise ValueError("filename SHA prefix does not match approved source")
    if data["approval_scope"] != APPROVAL:
        raise ValueError("explicit owner-directed in-game review is required")
    reason = data["owner_request"]
    if not isinstance(reason, str) or not 8 <= len(reason) <= 300:
        raise ValueError("owner instruction description required, 8..300 characters")
    if "\r" in reason or "\n" in reason or "\x00" in reason:
        raise ValueError("multiline owner instruction prohibited")
    return {
        "sha": sha, "request_id": match.group(1) + "-" + match.group(2) + "-" + match.group(3),
        "path": name,
    }


def verify_reachable_on_private_main(sha, token, opener=urlopen):
    """GitHub compare(BASE=requested, HEAD=main): ahead/identical = merged history."""
    if not token:
        raise ValueError("private read token is not configured")
    url = ("https://api.github.com/repos/ngocnhanvo/beast-arena/compare/"
           + sha + "...main")
    request = Request(url, headers={
        "Authorization": "Bearer " + token,
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "beast-approved-sprite-release-gate",
    })
    try:
        with opener(request, timeout=25) as response:
            data = json.load(response)
    except (HTTPError, URLError) as err:
        raise ValueError("cannot verify requested PRIVATE source ancestry") from err
    if data.get("status") not in ("ahead", "identical"):
        raise ValueError("requested PRIVATE sprite source is not reachable from main")
    if data.get("base_commit", {}).get("sha") != sha:
        raise ValueError("Private compare API did not resolve exact requested source SHA")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--request", required=True, help="One added Public main request file")
    parser.add_argument("--repo-root", default=".")
    parser.add_argument("--verify-private-main", action="store_true")
    parser.add_argument("--github-output", default="")
    args = parser.parse_args()
    try:
        result = validate_request(args.repo_root, args.request)
        if args.verify_private_main:
            verify_reachable_on_private_main(
                result["sha"], os.environ.get("BEAST_ARENA_READ_TOKEN", ""))
        if args.github_output:
            with open(args.github_output, "a", encoding="utf-8") as file:
                for field in ("sha", "request_id"):
                    file.write(field + "=" + result[field] + "\n")
        print("APPROVED_SPRITE_REQUEST_PASS: source_sha="
              + result["sha"] + " request_id=" + result["request_id"])
    except (ValueError, OSError, TypeError, KeyError, json.JSONDecodeError) as err:
        parser.exit(2, "APPROVED_SPRITE_REQUEST_FAIL: " + str(err) + "\n")


if __name__ == "__main__":
    main()
