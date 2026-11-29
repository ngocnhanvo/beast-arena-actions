#!/usr/bin/env python3
"""One-shot real manual-release and same-tab freshness canary, trusted-main only."""
import json
import os
import re
import time
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen
from playwright.sync_api import Error as BrowserError, sync_playwright

URL = "https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/"
API = "https://api.github.com/repos/ngocnhanvo/beast-arena-actions"
OUT = Path("playwright-report/live-tab-canary")
OUT.mkdir(parents=True, exist_ok=True)
PIN = os.environ.get("BEAST_REQUEST_SOURCE_SHA") or Path("ci/sprite-release-source.sha").read_text().strip()
assert re.fullmatch("[a-f0-9]{40}", PIN)
TOKEN = os.environ["GH_TOKEN"]

def github(method, path, value=None):
    headers = {"Authorization": "Bearer "+TOKEN, "Accept": "application/vnd.github+json",
               "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "beast-live-tab-canary"}
    raw = json.dumps(value).encode() if value is not None else None
    if raw is not None:
        headers["Content-Type"] = "application/json"
    try:
        with urlopen(Request(API+path, method=method, data=raw, headers=headers), timeout=20) as response:
            body = response.read()
            return json.loads(body) if body else None
    except HTTPError as exc:
        raise RuntimeError("GitHub %s %s HTTP %s" % (method, path, exc.code)) from exc

def manual_runs():
    return github("GET", "/actions/workflows/build.yml/runs?event=workflow_dispatch&per_page=25")["workflow_runs"]

def state(page):
    return page.evaluate("""() => ({
      url: location.href,
      guard: window.__beastReleaseGuard ? {
         status: window.__beastReleaseGuard.status,
         release: window.__beastReleaseGuard.release,
         error: window.__beastReleaseGuard.error || null
      } : null,
      proof: window.__beastCanonicalInputProof || null
    })""")

def main():
    report = {"status": "NOT_RUN", "source_sha": PIN, "steps": [], "manual_run_id": None,
              "dispatch_to_visible_seconds": None, "pck_requests": [], "navigations": [], "errors": []}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", headless=True, args=[
            "--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        page = browser.new_page(viewport={"width": 1200, "height": 800})
        page.on("request", lambda r: report["pck_requests"].append(r.url) if ".pck" in r.url else None)
        page.on("framenavigated", lambda f: report["navigations"].append(f.url)
                if f == page.main_frame else None)
        page.on("pageerror", lambda e: report["errors"].append(str(e)))
        try:
            for _ in range(6):
                response = page.goto(URL, wait_until="domcontentloaded", timeout=45000)
                if response and response.status == 200:
                    break
                page.wait_for_timeout(1500)
            else:
                raise AssertionError("Owner URL not HTTP 200")
            page.wait_for_function(
                "() => window.__beastReleaseGuard?.status==='current' && "
                "window.__beastCanonicalInputProof?.ready===true", timeout=120000)
            old = state(page)
            assert old["url"] == URL
            # A new approved sprite can replace a different deployed source.
            # Only the legacy pinned-source canary requires the old version to match.
            if not os.environ.get("BEAST_REQUEST_SOURCE_SHA"):
                assert old["guard"]["release"]["source_sha"] == PIN
            early_id = os.environ.get("BEAST_EARLY_DISPATCH_RUN_ID", "")
            early_started = os.environ.get("BEAST_EARLY_DISPATCH_STARTED_UNIX", "")
            if bool(early_id) != bool(early_started):
                raise AssertionError("Incomplete early-dispatch provenance")
            if early_id:
                if not re.fullmatch(r"[1-9][0-9]*", early_id):
                    raise AssertionError("Early run ID must be positive integer")
                try:
                    early_epoch = float(early_started)
                except ValueError as exc:
                    raise AssertionError("Invalid early dispatch start") from exc
                if not 0 < time.time() - early_epoch < 540:
                    raise AssertionError("Early dispatch start is outside canary window")
                verified_run = github("GET", "/actions/runs/" + early_id)
                if (verified_run.get("event") != "workflow_dispatch"
                        or verified_run.get("head_branch") != "main"
                        or verified_run.get("display_title") != "Sprite release " + PIN):
                    raise AssertionError("Early dispatch run provenance mismatch")
                if str(old["guard"]["release"].get("build_run_id")) == early_id:
                    raise AssertionError("Chrome tab opened after requested release already deployed")
                report["steps"].append("chrome_opened_before_new_release_is_live")
            old_rev = old["guard"]["release"]["revision"]
            report["old_revision"] = old_rev
            report["steps"].append("old_game_loaded_in_open_browser_tab")
            if early_id:
                # Dispatch started in parallel with Python/browser installation.
                # No second POST! The actual run must predate tab observation.
                run_id = int(early_id)
                report["manual_run_id"] = run_id
                report["steps"].append("early_dispatch_run_verified_no_duplicate_post")
                elapsed = lambda: time.time() - early_epoch
                print("SPRITE_CANARY_REUSED_EARLY_RUN=" + early_id, flush=True)
            else:
                seen = {int(r["id"]) for r in manual_runs()}
                start = time.monotonic()
                github("POST", "/actions/workflows/build.yml/dispatches", {
                    "ref": "main", "inputs": {
                        "sprite_release": "true", "private_source_sha": PIN,
                        "deploy_pages": "true", "publish_public_artifacts": "false"}})
                report["steps"].append("github_manual_workflow_dispatch_HTTP204")
                print("SPRITE_CANARY_MANUAL_DISPATCH_SENT", flush=True)
                run_id = None
                elapsed = lambda: time.monotonic() - start
            run_success = False
            game_verified = False
            last_get = 0
            deadline = time.monotonic()+540
            while time.monotonic() < deadline:
                now = time.monotonic()
                if now-last_get >= 5:
                    last_get = now
                    if run_id is None:
                        for r in manual_runs():
                            if (int(r["id"]) not in seen and r["event"] == "workflow_dispatch"
                                    and r.get("display_title") == "Sprite release " + PIN):
                                run_id = int(r["id"])
                                report["manual_run_id"] = run_id
                                print("SPRITE_CANARY_MANUAL_RUN="+str(run_id), flush=True)
                                break
                    if run_id:
                        r = github("GET", "/actions/runs/"+str(run_id))
                        if r["status"] == "completed":
                            if r["conclusion"] != "success":
                                raise AssertionError("Manual release failed: "+str(r["conclusion"]))
                            run_success = True
                try:
                    snap = state(page)
                except BrowserError:
                    snap = None
                if run_id and snap and not game_verified:
                    guard = snap["guard"] or {}
                    info = guard.get("release") or {}
                    proof = snap["proof"] or {}
                    pack = URL + str(info.get("pack", ""))
                    real_pck = any(q.split("?", 1)[0] == pack for q in report["pck_requests"])
                    if (info.get("revision") and info["revision"] != old_rev
                        and str(info.get("build_run_id")) == str(run_id)
                        and info.get("source_sha") == PIN and guard.get("status") == "current"
                        and snap["url"] == URL and real_pck
                        and proof.get("ready") is True and proof.get("source_sha") == PIN):
                        report["dispatch_to_visible_seconds"] = round(elapsed(),2)
                        report["new_revision"] = info["revision"]
                        report["new_pack"] = info["pack"]
                        report["steps"].append("same_tab_auto_loaded_new_versioned_pck")
                        print("SPRITE_LIVE_TAB_VISIBLE_SECONDS="+str(report["dispatch_to_visible_seconds"]), flush=True)
                        page.keyboard.press("g")
                        page.wait_for_function(
                            "() => {const p=window.__beastCanonicalInputProof;"
                            "return p?.accepted_kick_count>0 && "
                            "[0,1,2,3,4,5].every(i=>p.kick_drawn_frames.includes(i)) && "
                            "[0,1,2,3,4,5].every(i=>p.kick_presented_frames.includes(i));}",
                            timeout=30000)
                        report["steps"].append("real_G_all_6_cels_drawn")
                        new_proof = state(page)["proof"] or {}
                        if new_proof.get("jump_native_frame_count") is not None:
                            if (new_proof.get("jump_native_frame_count") != 6
                                    or new_proof.get("jump_native_cell_height") != 80
                                    or new_proof.get("jump_playback_frame_count") != 4):
                                raise AssertionError("New owner Jump4 playback must retain 6x80px archival source")
                            page.wait_for_timeout(950)
                            starting_jump_events = int(new_proof["jump_events"])
                            page.keyboard.down("g")
                            page.keyboard.down("f")
                            page.wait_for_timeout(65)
                            page.keyboard.up("f")
                            page.keyboard.up("g")
                            page.wait_for_function(
                                "() => {const p=window.__beastCanonicalInputProof;"
                                "return p?.jump_events>" + str(starting_jump_events) + " && "
                                "[0,1,2,3].every(i=>p.jump_drawn_frames.includes(i)) && "
                                "p.jump_drawn_frames.length===4 && "
                                "[0,1,2,3].every(i=>p.jump_rendered_frames.includes(i)) && "
                                "p.jump_rendered_frames.length===4;}",
                                timeout=30000)
                            report["steps"].append("preopened_tab_real_FG_jump4_first_four_frames_drawn")
                        game_verified = True
                if run_success and game_verified:
                    break
                time.sleep(2)
            else:
                raise AssertionError("Manual release or same-tab refresh timed out")
            assert report["dispatch_to_visible_seconds"] <= 450
            assert not report["errors"], repr(report["errors"])
            report["status"] = "PASS_REAL_MANUAL_DISPATCH_AND_SAME_TAB_REFRESH"
            report["dispatch_to_completed_seconds"] = round(elapsed(),2)
            page.screenshot(path=str(OUT/"after-update.png"), full_page=True)
            print("SPRITE_LIVE_TAB_CANARY_PASS run_id=%s visible_seconds=%s" % (
                run_id, report["dispatch_to_visible_seconds"]), flush=True)
        except Exception as exc:
            report["status"] = "FAIL"
            report["reason"] = str(exc)
            try:
                page.screenshot(path=str(OUT/"failure.png"), full_page=True)
            except Exception:
                pass
            raise
        finally:
            (OUT/"result.json").write_text(json.dumps(report,indent=2))
            browser.close()

if __name__ == "__main__":
    main()
