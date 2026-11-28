#!/usr/bin/env python3
"""Start the exact approved sprite release BEFORE installing Playwright.

The request has already passed commit shape, owner-review intent and PRIVATE
source ancestry checks. A new workflow_dispatch is triggered once and its
actual run ID is passed to the later browser (which must open before deploy).
"""
import argparse
import json
import re
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
import os

API = "https://api.github.com/repos/ngocnhanvo/beast-arena-actions"
SHA40 = re.compile(r"[0-9a-f]{40}\Z")


def github(method, path, token, payload=None, opener=urlopen):
    headers = {
        "Authorization": "Bearer " + token,
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "beast-arena-approved-release-early-dispatch",
    }
    data = None if payload is None else json.dumps(payload).encode()
    if data is not None:
        headers["Content-Type"] = "application/json"
    req = Request(API + path, headers=headers, data=data, method=method)
    try:
        with opener(req, timeout=25) as resp:
            raw = resp.read()
            return json.loads(raw) if raw else {}
    except (HTTPError, URLError) as exc:
        raise RuntimeError("GitHub " + method + " " + path + " unavailable") from exc


def matching_new_run(workflow_runs, previous_ids, source_sha):
    """Never confuse an older/manual same-source build for THIS release."""
    matches = []
    for item in workflow_runs:
        if (item.get("event") == "workflow_dispatch"
                and item.get("head_branch") == "main"
                and item.get("display_title") == "Sprite release " + source_sha
                and isinstance(item.get("id"), int)
                and item["id"] not in previous_ids):
            matches.append(item["id"])
    if len(matches) > 1:
        raise ValueError("Ambiguous new manual release runs for this SHA")
    return matches[0] if matches else None


def dispatch_exact_source(source_sha, token, api=github,
                          sleep=time.sleep, now=time.time):
    if not isinstance(source_sha, str) or not SHA40.fullmatch(source_sha):
        raise ValueError("Exact Private source SHA must be lowercase 40hex")
    if not token:
        raise ValueError("GitHub Actions write token not configured")
    path = "/actions/workflows/build.yml/runs?event=workflow_dispatch&per_page=50"
    before = api("GET", path, token)
    known_ids = {x["id"] for x in before.get("workflow_runs", [])
                 if isinstance(x.get("id"), int)}
    started = now()
    api("POST", "/actions/workflows/build.yml/dispatches", token, {
        "ref": "main",
        "inputs": {
            "sprite_release": "true",
            "private_source_sha": source_sha,
            "deploy_pages": "true",
            "publish_public_artifacts": "false",
        },
    })
    for attempt in range(25):
        runs = api("GET", path, token)
        selected = matching_new_run(
            runs.get("workflow_runs", []), known_ids, source_sha)
        if selected:
            return selected, started
        if attempt < 24:
            sleep(2)
    raise RuntimeError("Actual workflow_dispatch was not discoverable within 50 seconds")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--source-sha", required=True)
    parser.add_argument("--github-output", required=True)
    args = parser.parse_args()
    run_id, started = dispatch_exact_source(
        args.source_sha, os.environ.get("GH_TOKEN", ""))
    output = Path(args.github_output)
    with output.open("a", encoding="utf-8") as stream:
        stream.write("run_id=" + str(run_id) + "\n")
        stream.write("started_unix=" + ("%.6f" % started) + "\n")
    print("SPRITE_EARLY_DISPATCH_PASS run_id=%s source_sha=%s" % (
        run_id, args.source_sha), flush=True)


if __name__ == "__main__":
    main()
