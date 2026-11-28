#!/usr/bin/env python3
"""Read-only watch of one approved Public sprite request and exact child build.

Never push, redispatch, or call GitHub write APIs. Parent SUCCESS includes
the preopened real-browser live-tab canary; child SUCCESS plus required job
conclusions includes Godot, Pages, and canonical browser. The owner's own
device and artistic signoff remain separate gates.
"""
import argparse
import json
import os
import re
import time
from datetime import datetime, timedelta, timezone
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

API = "https://api.github.com/repos/ngocnhanvo/beast-arena-actions"
PARENT_PATH = ".github/workflows/approved-sprite-release-request.yml"
CHILD_PATH = ".github/workflows/build.yml"
REQUIRED_JOBS = (
    "Validate public CI configuration",
    "Import, test, export game source",
    "Publish Web game to GitHub Pages (PUBLIC)",
)
PARENT_JOB = "release-and-watch-existing-tab"
PARENT_BROWSER_STEP = "Watch PRE-deploy Chrome tab and verify exact already-triggered release"
PAGES_JOB = "Publish Web game to GitHub Pages (PUBLIC)"
PAGES_REQUIRED_STEPS = (
    "Confirm Pages deployment completed",
    "Verify real canonical G and ALL 4 rendered frames",
)
SHA = re.compile(r"[0-9a-f]{40}\Z")


def github_get(path, token="", opener=urlopen):
    if not path.startswith("/actions/") or "://" in path:
        raise ValueError("Only PUBLIC GitHub Actions read API is supported")
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "beast-arena-approved-sprite-readonly-watch",
    }
    if token:
        headers["Authorization"] = "Bearer " + token
    try:
        with opener(Request(API + path, headers=headers), timeout=20) as response:
            return json.load(response)
    except (HTTPError, URLError) as exc:
        raise RuntimeError("Cannot read GitHub Actions " + path +
                           "; do not re-push a possibly accepted release") from exc


def single_run(runs, condition, label):
    matches = [r for r in runs if condition(r)]
    if len(matches) > 1:
        raise ValueError("Ambiguous " + label + "; do not associate unrelated run")
    return matches[0] if matches else None


def utc_stamp(value):
    try:
        result = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except (AttributeError, ValueError) as exc:
        raise ValueError("GitHub run has no valid created_at") from exc
    if result.tzinfo is None:
        raise ValueError("GitHub run timestamp lacks UTC offset")
    return result.astimezone(timezone.utc)



def required_job(jobs, name, where):
    matches = [j for j in jobs if j.get("name") == name]
    if len(matches) != 1 or matches[0].get("status") != "completed" or (
            matches[0].get("conclusion") != "success"):
        raise RuntimeError("Completed " + where + " missing required job PASS: " + name)
    return matches[0]


def required_step(job, name, where):
    matches = [s for s in job.get("steps", []) if s.get("name") == name]
    if len(matches) != 1 or matches[0].get("status") != "completed" or (
            matches[0].get("conclusion") != "success"):
        raise RuntimeError(where + " missing required step PASS (not skipped): " + name)
    return matches[0]


def confirm_real_browser_and_deploy(parent_jobs, child_jobs):
    """Job-level success alone is NOT proof a conditional browser step ran."""
    preopened = required_job(parent_jobs, PARENT_JOB, "owner-approved parent")
    required_step(preopened, PARENT_BROWSER_STEP, "owner-approved parent browser")
    for name in REQUIRED_JOBS:
        required_job(child_jobs, name, "Godot/Pages child")
    pages = required_job(child_jobs, PAGES_JOB, "Godot/Pages child")
    for name in PAGES_REQUIRED_STEPS:
        required_step(pages, name, "canonical Pages browser")
    attempts = [step for step in pages.get("steps", [])
                if step.get("name", "").startswith("Deploy Pages (attempt ")
                and step.get("status") == "completed"
                and step.get("conclusion") == "success"]
    if not attempts:
        raise RuntimeError("canonical Pages deployment missing a successful deploy attempt")
    return [PARENT_BROWSER_STEP, *PAGES_REQUIRED_STEPS, attempts[0]["name"]]


def watch_release(public_sha, private_sha, *, token="", timeout_seconds=1020,
                  poll_seconds=12, parent_run_id=None, child_run_id=None,
                  api=github_get, now=time.monotonic, sleep=time.sleep):
    if not (isinstance(public_sha, str) and SHA.fullmatch(public_sha) and
            isinstance(private_sha, str) and SHA.fullmatch(private_sha)):
        raise ValueError("PUBLIC and PRIVATE source SHAs must be full 40 lowercase hex")
    if not 1 <= poll_seconds <= 120 or not 1 <= timeout_seconds <= 3600:
        raise ValueError("Invalid watch timeout or poll interval")
    if parent_run_id is not None and (type(parent_run_id) is not int or parent_run_id <= 0):
        raise ValueError("parent_run_id must be a positive integer")
    if child_run_id is not None and (type(child_run_id) is not int or child_run_id <= 0):
        raise ValueError("child_run_id must be a positive integer")
    if child_run_id is not None and parent_run_id is None:
        raise ValueError("Resume with child_run_id requires parent_run_id")
    deadline = now() + timeout_seconds
    parent_id = parent_run_id
    child_id = child_run_id
    parent_created = None
    parent = None
    child = None
    polls = 0
    while True:
        polls += 1
        if parent_id is None:
            runs = api("/actions/runs?event=push&per_page=100", token)
            parent = single_run(runs.get("workflow_runs", []),
                lambda r: (r.get("event") == "push"
                           and r.get("path") == PARENT_PATH
                           and r.get("head_branch") == "main"
                           and r.get("head_sha") == public_sha),
                "owner-approved one-file parent")
            if parent:
                parent_id = parent["id"]
                parent_created = utc_stamp(parent["created_at"])
        else:
            parent = api("/actions/runs/" + str(parent_id), token)
            if (parent.get("head_sha") != public_sha or
                    parent.get("head_branch") != "main" or
                    parent.get("event") != "push" or
                    parent.get("path") != PARENT_PATH):
                raise ValueError("Parent GitHub Actions identity changed")
            if parent_created is None:
                parent_created = utc_stamp(parent["created_at"])
        if parent:
            if parent.get("status") == "completed" and parent.get("conclusion") != "success":
                raise RuntimeError("Approved parent %s failed: %s" %
                                   (parent_id, parent.get("conclusion")))
            if child_id is None:
                runs = api("/actions/runs?event=workflow_dispatch&per_page=100", token)
                child = single_run(runs.get("workflow_runs", []),
                    lambda r: (r.get("event") == "workflow_dispatch"
                               and r.get("path") == CHILD_PATH
                               and r.get("head_branch") == "main"
                               and r.get("head_sha") == public_sha
                               and r.get("display_title") == "Sprite release " + private_sha
                               and parent_created <= utc_stamp(r.get("created_at"))
                               <= parent_created + timedelta(minutes=13)),
                    "exact-source child within parent runtime window")
                if child:
                    child_id = child["id"]
            else:
                child = api("/actions/runs/" + str(child_id), token)
                if (child.get("event") != "workflow_dispatch" or
                        child.get("head_sha") != public_sha or
                        child.get("path") != CHILD_PATH or
                        child.get("display_title") != "Sprite release " + private_sha):
                    raise ValueError("Child GitHub Actions identity changed")
            if child and child.get("status") == "completed" and child.get("conclusion") != "success":
                raise RuntimeError("Godot/Pages child %s failed: %s" %
                                   (child_id, child.get("conclusion")))
            if (parent.get("status") == "completed"
                    and parent.get("conclusion") == "success" and child
                    and child.get("status") == "completed"
                    and child.get("conclusion") == "success"):
                # A green Pages *job* can contain SKIPPED browser/deploy steps.
                # Require actual terminal SUCCESS of the real browser and the
                # Pages deployment steps from BOTH linked workflows.
                parent_jobs = api("/actions/runs/" + str(parent_id)
                                  + "/jobs?per_page=100", token).get("jobs", [])
                child_jobs = api("/actions/runs/" + str(child_id)
                                 + "/jobs?per_page=100", token).get("jobs", [])
                steps = confirm_real_browser_and_deploy(parent_jobs, child_jobs)
                return {
                    "status": "CI_PAGES_CANONICAL_CHROMIUM_PASS_OWNER_PC_NOT_VERIFIED",
                    "public_release_commit": public_sha,
                    "private_source_sha": private_sha,
                    "parent_run_id": parent_id,
                    "child_run_id": child_id,
                    "parent_url": "https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/" + str(parent_id),
                    "child_url": "https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/" + str(child_id),
                    "parent_created_at": parent["created_at"],
                    "child_created_at": child["created_at"],
                    "required_jobs": list(REQUIRED_JOBS),
                    "verified_steps": steps,
                    "polls": polls,
                }
        remaining = deadline - now()
        if remaining <= 0:
            raise TimeoutError("Timed out; parent=%s child=%s. "
                               "DO NOT re-push: resume read-only watch" %
                               (parent_id, child_id))
        sleep(min(poll_seconds, remaining))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--public-sha", required=True)
    parser.add_argument("--private-sha", required=True)
    parser.add_argument("--timeout-seconds", type=int, default=1020)
    parser.add_argument("--poll-seconds", type=int, default=12)
    parser.add_argument("--parent-run-id", type=int, default=None,
                        help="optional exact known parent ID; skip last-100-run discovery")
    parser.add_argument("--child-run-id", type=int, default=None,
                        help="optional exact known child ID for old/historical release")
    args = parser.parse_args()
    try:
        result = watch_release(
            args.public_sha, args.private_sha,
            token=os.environ.get("GH_TOKEN") or os.environ.get("BEAST_ARENA_READ_TOKEN", ""),
            timeout_seconds=args.timeout_seconds, poll_seconds=args.poll_seconds,
            parent_run_id=args.parent_run_id, child_run_id=args.child_run_id)
    except (ValueError, RuntimeError, TimeoutError, TypeError, KeyError) as exc:
        parser.exit(2, "APPROVED_SPRITE_RELEASE_WATCH_FAIL: " + str(exc)
                    + "\nAlready pushed? Inspect existing run IDs; NEVER auto-push again.\n")
    print(json.dumps(result, ensure_ascii=False, sort_keys=True), flush=True)


if __name__ == "__main__":
    main()
