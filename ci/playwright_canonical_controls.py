"""Verify native Base Idle/Walk/Punch/Kick drawn on the real canonical user URL.

Compatibility with pre-probe approved Kick4 revision is retained for the
Public pipeline push. New game revisions must expose full draw evidence.
"""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

OWNER = "https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/"
ROOT = "https://ngocnhanvo.github.io/beast-arena-actions/"
OUT = Path("playwright-report/canonical-g")
OUT.mkdir(parents=True, exist_ok=True)

def await_proof(page, predicate, timeout=12000):
    fn = "() => {const s=window.__beastCanonicalInputProof; return s && (" + predicate + ") ? s : false;}"
    return page.wait_for_function(fn, polling=50, timeout=timeout).json_value()

def main():
    report = {"url": OWNER, "status": "NOT_RUN", "steps": []}
    with sync_playwright() as pw:
        options = {"headless": True, "args": [
            "--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"]}
        if os.environ.get("BEAST_PLAYWRIGHT_CHANNEL"):
            options["channel"] = os.environ["BEAST_PLAYWRIGHT_CHANNEL"]
        browser = pw.chromium.launch(**options)
        page = browser.new_page(viewport={"width": 1200, "height": 800})
        errors = []
        pack_requests = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        # Assert the actual GODOT loader, not a separate test-only request,
        # fetches the immutable versioned PCK during game initialization.
        page.on("request", lambda request: (
            pack_requests.append(request.url)
            if ".pck" in request.url else None))
        try:
            root = page.request.get(ROOT, timeout=20000)
            if root.status != 200:
                raise AssertionError("Fastlane must preserve existing root Pages: " + str(root.status))
            report["steps"].append("root_http_200")
            for _ in range(6):
                response = page.goto(OWNER, wait_until="domcontentloaded", timeout=50000)
                if response and response.status == 200:
                    break
                page.wait_for_timeout(1200)
            else:
                raise AssertionError("Owner Physics V2 Pages is not HTTP 200")
            canvas = page.locator("canvas#canvas").first
            if not canvas.count():
                canvas = page.locator("canvas").first
            canvas.wait_for(state="visible", timeout=120000)
            if os.environ.get("BEAST_REQUIRE_FRESH_RELEASE") == "1":
                guard = page.wait_for_function(
                    "() => {const s=window.__beastReleaseGuard;"
                    "return s && s.status==='current' ? s.release : false;}",
                    timeout=40000).json_value()
                report["release_guard"] = guard
                expected_sha = os.environ.get("BEAST_EXPECT_SOURCE_SHA", "")
                if expected_sha and guard.get("source_sha") != expected_sha:
                    raise AssertionError("Versioned game SHA mismatch")
                if not guard.get("pack", "").startswith("index."):
                    raise AssertionError("Immutable PCK missing")
                # A HEAD/GET made by test code alone is insufficient: ensure
                # the game loader itself requested this exact immutable asset.
                expected_pack = OWNER + guard["pack"]
                report["godot_pck_requests"] = pack_requests.copy()
                if not any(url.split("?", 1)[0] == expected_pack for url in pack_requests):
                    raise AssertionError("Godot did NOT download versioned PCK: " + repr(pack_requests))
                expected_pipeline_sha = os.environ.get("BEAST_EXPECT_PIPELINE_SHA", "")
                if expected_pipeline_sha and guard.get("pipeline_sha") != expected_pipeline_sha:
                    raise AssertionError("Versioned Web release pipeline SHA mismatch")
            if page.url != OWNER:
                raise AssertionError("Owner URL is not exact canonical URL")
            start = await_proof(page, "s.ready === true && s.controls_v2 === true", 120000)
            expected = os.environ.get("BEAST_EXPECT_SOURCE_SHA", "")
            if expected and start.get("source_sha") != expected:
                # Pages CDN can be briefly stale; retry the SAME unmodified URL.
                for retry in range(3):
                    page.wait_for_timeout(1200)
                    page.reload(wait_until="domcontentloaded", timeout=50000)
                    start = await_proof(page, "s.ready === true && s.controls_v2 === true", 120000)
                    if start.get("source_sha") == expected:
                        break
                if start.get("source_sha") != expected:
                    raise AssertionError("Stale Pages source: " + str(start.get("source_sha")) + " != " + expected)
            report["start"] = start
            if start.get("kick_native_cell_height") != 80:
                raise AssertionError("Kick must use native 80px frame height: " + str(start.get("kick_native_cell_height")))
            if start.get("kick_native_frame_count") != 6:
                raise AssertionError("Kick6 must have six 120x80 source frames: " + str(start.get("kick_native_frame_count")))
            focus = page.evaluate("document.activeElement && document.activeElement.tagName")
            report["focus"] = focus
            if focus != "CANVAS":
                raise AssertionError("Canvas not focused for user G: " + str(focus))
            # No click, no ?e2e=1, no synthetic Godot command.
            page.keyboard.press("g")
            got = await_proof(page, "s.g_keydown_count > " + str(start["g_keydown_count"]))
            report["input"] = got
            report["steps"].append("real_G_received")
            attack = await_proof(page,
                "s.accepted_kick_count > " + str(start["accepted_kick_count"])
                + " && s.last_attack_id === 'front_kick'")
            report["attack"] = attack
            report["steps"].append("real_kick_accepted")
            drawn = await_proof(page, "[0,1,2,3,4,5].every(i=>s.kick_drawn_frames.includes(i))")
            if not all(i in drawn.get("kick_presented_frames", []) for i in (0, 1, 2, 3, 4, 5)):
                raise AssertionError("Kick6 was drawn but not all six phases presented")
            report["drawn"] = drawn
            report["steps"].append("six_right_leg_kick_cels_actually_drawn_by_PixelView")
            # Genuine overlapping F/G keys on the identical canonical page,
            # after the G strike has recovered. Must be one real motor jump,
            # only the FIRST FOUR drawn native 80px poses; no stray attacks.
            if start.get("jump_native_frame_count") is not None:
                if (start.get("jump_native_frame_count") != 6
                    or start.get("jump_native_cell_height") != 80
                    or start.get("jump_playback_frame_count") != 4):
                    raise AssertionError("Jump must preserve 6-cell source but play only first 4 native 80px poses")
                page.wait_for_timeout(950)
                before_jump = await_proof(page, "s.jump_events >= 0 && s.jump_drawn_frames")
                start_jump = int(before_jump["jump_events"])
                start_land = int(before_jump["landing_events"])
                start_punches = int(before_jump["accepted_punch_count"])
                start_kicks = int(before_jump["accepted_kick_count"])
                # Browser dispatch can stall mid-call: a 45ms F lead
                # previously consumed the 7-tick chord buffer as a PUNCH.
                # Press G then F with no artificial delay between keydowns,
                # retain their shared hold for 65ms, and release both.
                page.keyboard.down("g")
                page.keyboard.down("f")
                page.wait_for_timeout(65)
                page.keyboard.up("f")
                page.keyboard.up("g")
                try:
                    jump_started = await_proof(page,
                        "s.jump_events > " + str(start_jump), 8000)
                    report["jump_started"] = jump_started
                    print("JUMP4_CHROME_PHYSICS_ACCEPTED="+json.dumps({
                        "jump_events":jump_started.get("jump_events"),
                        "jump_visual_clip":jump_started.get("jump_visual_clip"),
                        "jump_rendered_frames":jump_started.get("jump_rendered_frames"),
                        "jump_drawn_frames":jump_started.get("jump_drawn_frames")}),flush=True)
                    drawn = await_proof(page,
                        "[0,1,2,3].every(i=>s.jump_drawn_frames.includes(i)) && s.jump_drawn_frames.every(i=>i>=0&&i<4)",
                        10000)
                    report["jump_all_drawn"] = drawn
                    jump = await_proof(page,
                        "s.landing_events > " + str(start_land),10000)
                except Exception as e:
                    proof = page.evaluate("window.__beastCanonicalInputProof || null")
                    report["jump_debug_on_fail"] = proof
                    print("JUMP4_CHROME_DEBUG_FAIL="+json.dumps(proof),flush=True)
                    raise
                if (jump["accepted_punch_count"] != start_punches
                    or jump["accepted_kick_count"] != start_kicks
                    or jump.get("jump_rendered_frames") != [0,1,2,3]
                    or jump.get("jump_drawn_frames") != [0,1,2,3]):
                    raise AssertionError("F+G jump lost poses or emitted an unrelated attack")
                report["jump"] = {
                    "rendered": jump["jump_rendered_frames"],
                    "drawn": jump["jump_drawn_frames"],
                    "events": jump["jump_events"],
                    "landings": jump["landing_events"]}
                report["steps"].append("real_FplusG_first_four_original_80px_jump_frames_drawn_no_4_5_and_land")

            # One canonical owner-facing build must show the ACTUAL newly
            # integrated Idle/Walk/Punch pixels, not pass solely because the
            # old Kick4 input G still works. The previously approved compiled
            # SHA predates these read-only draw counters.
            legacy_source = "51caca5f01da58f48434114596cc989f2c0c0ed0"
            if start.get("source_sha") == legacy_source:
                report["multi_clip_status"] = "LEGACY_KICK4_ONLY"
                report["steps"].append("legacy_source_has_no_other_clip_draw_probes")
            else:
                required = ("idle_drawn_frames", "walk_drawn_frames",
                            "punch_drawn_frames", "punch_presented_frames",
                            "accepted_punch_count", "punch_hand",
                            "idle_native_frame_count", "walk_native_frame_count",
                            "punch_native_frame_count")
                missing = sorted(k for k in required if k not in start)
                if missing:
                    raise AssertionError("New game must expose all Base clip draw probes: " + repr(missing))
                for name, count in (("idle", 12), ("walk", 4), ("punch", 4)):
                    if start[name + "_native_frame_count"] != count:
                        raise AssertionError(name + " native frame count mismatch")
                # IDLE: verify every cel was actually drawn, not merely selected
                # by the animation controller. Native 12 x 100ms breathing.
                idle = await_proof(page,
                    "[0,1,2,3,4,5,6,7,8,9,10,11].every(i=>s.idle_drawn_frames.includes(i))",
                    14000)
                report["idle"] = idle["idle_drawn_frames"]
                report["steps"].append("idle12_all_cels_actually_drawn")
                # WALK: hold physical D direction long enough for four
                # world-distance keyed 0.756m poses at 4.2m/s. No test-only
                # Godot scene commands or ?e2e=1 query.
                page.keyboard.down("d")
                try:
                    walk = await_proof(page,
                        "[0,1,2,3].every(i=>s.walk_drawn_frames.includes(i))",
                        18000)
                finally:
                    page.keyboard.up("d")
                report["walk"] = walk["walk_drawn_frames"]
                report["steps"].append("walk4_all_cels_actually_drawn_under_real_D")
                # Wait for the previous attack/motion to finish before F.
                await_proof(page, "s.last_attack_id === 'front_kick' && "
                    "s.walk_active === false && s.idle_drawn_frames.length >= 12",
                    8000)
                # PUNCH: one real F right strike, one left strike. Per-attack
                # draw history is reset at the next accepted attack, so each
                # hand must be sampled before pressing F again.
                punch_results = []
                for hand, required_cels in (("right", [0,1,2]), ("left", [2,3])):
                    previous = await_proof(page, "s.ready === true")
                    previous_count = int(previous["accepted_punch_count"])
                    page.keyboard.press("f")
                    wanted = "[" + ",".join(str(i) for i in required_cels) + "]"
                    predicate = ("s.accepted_punch_count > " + str(previous_count)
                        + " && s.punch_hand === '" + hand + "'"
                        + " && " + wanted + ".every(i=>s.punch_drawn_frames.includes(i))"
                        + " && " + wanted + ".every(i=>s.punch_presented_frames.includes(i))")
                    punch = await_proof(page, predicate, 15000)
                    punch_results.append({"hand": hand, "drawn": punch["punch_drawn_frames"],
                                          "presented": punch["punch_presented_frames"]})
                    if hand == "right":
                        # Input blocked during startup/active/recovery: a
                        # second F must be sent after first attack completes.
                        page.wait_for_timeout(900)
                report["punch"] = punch_results
                report["steps"].append("punch4_real_right_and_left_F_drawn")
                report["multi_clip_status"] = "PASS_ALL_BASE_CLIPS_DRAWN"
                page.screenshot(path=str(OUT / "after-all-base-clips.png"), full_page=True)
            # New opt-in local review tools. Legacy approved packages without
            # this feature remain valid; this release must report availability.
            if os.environ.get("BEAST_REQUIRE_ANIMATION_DEBUG") == "1" and start.get("animation_debug_available") is not True:
                raise AssertionError("Animation Debug not available on actual current live game")
            if start.get("animation_debug_available") is True:
                def debug_wait(predicate, timeout=10000):
                    return page.wait_for_function(
                        "() => {const d=window.__beastAnimationDebug; return d && (" +
                        predicate + ") ? d : false;}", timeout=timeout).json_value()
                def click_debug(name):
                    d = debug_wait("d.buttons && d.buttons." + name + ".length===2")
                    x, y = d["buttons"][name]
                    w, h = d["viewport_size"]
                    bounds = canvas.bounding_box()
                    # Godot's 960x540 viewport is letterboxed inside the
                    # browser's 1200x800 canvas. The former Y=34 click was
                    # inside the black band; the button center is Y~=91.
                    scale = min(bounds["width"] / w, bounds["height"] / h)
                    padding_x = (bounds["width"] - w * scale) / 2
                    padding_y = (bounds["height"] - h * scale) / 2
                    page.mouse.click(bounds["x"] + padding_x + x * scale,
                                     bounds["y"] + padding_y + y * scale)
                debug_wait("!d.open && d.time_scale===1")
                click_debug("toggle")
                debug_wait("d.open && d.panel_visible && d.speed_percent===25 && d.physics_wall_hz===15 && d.time_scale===0.25 && !d.game_paused")
                click_debug("frame_mode")
                debug_wait("d.mode==='frame' && d.game_paused && d.drawn_source_frame===0")
                page.keyboard.press("ArrowUp")
                debug_wait("d.clip==='Jump' && d.frame_count===4 && d.drawn_source_frame===0")
                for i in range(1,4):
                    click_debug("next")
                    debug_wait("d.source_frame===" + str(i) + " && d.drawn_source_frame===" + str(i))
                click_debug("next")
                debug_wait("d.frame===4 && d.source_frame===3 && d.drawn_source_frame===3")
                page.screenshot(path=str(OUT / "animation-debug-jump4.png"), full_page=True)
                click_debug("prev")
                debug_wait("d.frame===3 && d.drawn_source_frame===2")
                click_debug("slow_mode")
                debug_wait("d.mode==='slow' && !d.game_paused && d.time_scale===0.25")
                click_debug("close")
                debug_wait("!d.open && !d.panel_visible && !d.game_paused && d.time_scale===1 && d.physics_wall_hz===60")
                report["steps"].append("animation_debug_real_pointer_step_close_PASS")
                print("ANIMATION_DEBUG_CHROMIUM_PASS: pointer controls, four actual preview draws, restore 60Hz", flush=True)
            # Real key gesture on the SAME no-query playable game checks the
            # private-free owner-device acknowledgement. Browser evidence is
            # not falsely attributed to the owner's actual machine.
            page.keyboard.press("Shift+F8")
            pane = page.locator("#__beast_owner_receipt")
            pane.wait_for(state="visible", timeout=10000)
            receipt_text = pane.locator("textarea").input_value()
            receipt = json.loads(receipt_text)
            if receipt.get("evidence_type") != "OWNER_DEVICE_KEY_ACKNOWLEDGEMENT":
                raise AssertionError("Owner acknowledgement not captured")
            if receipt.get("timestamp_origin") != "device_clock_not_server_verified":
                raise AssertionError("Device timestamp origin must be explicit")
            if (receipt.get("source_sha") != start["source_sha"]
                    or receipt.get("game_ready") is not True
                    or receipt.get("loaded_source_matches_manifest") is not True):
                raise AssertionError("Owner receipt not tied to ready game source")
            if receipt.get("immutable_pack") != report.get("release_guard", {}).get("pack"):
                raise AssertionError("Owner receipt pack differs from manifest")
            if not receipt.get("manifest_last_verified_at_device_utc"):
                raise AssertionError("Owner receipt has no manifest verification time")
            report["owner_device_receipt_test"] = {
                "status": "PASS_BROWSER_SIMULATION_NOT_OWNER_DEVICE",
                "source_sha": receipt["source_sha"],
                "build_run_id": receipt["build_run_id"],
                "pack": receipt["immutable_pack"],
                "timestamp_origin": receipt["timestamp_origin"],
            }
            report["steps"].append("shift_f8_owner_receipt_matches_real_loaded_game")
            page.screenshot(path=str(OUT / "owner-receipt.png"), full_page=True)
            pane.get_by_role("button", name="Đóng").click()
            if pane.count() != 0:
                raise AssertionError("Owner receipt dialog did not close")
            report["steps"].append("owner_receipt_close_works")
            page.screenshot(path=str(OUT / "after-g.png"), full_page=True)
            if errors:
                raise AssertionError("Browser errors: " + repr(errors))
            if start.get("animation_debug_available") is True:
                page.goto(OWNER + "?anim=1", wait_until="domcontentloaded", timeout=50000)
                direct = debug_wait("d.open && d.panel_visible && d.speed_percent===25 && d.time_scale===0.25", 120000)
                if direct["source_sha"] != start["source_sha"]:
                    raise AssertionError("Animation query loaded different source")
                page.screenshot(path=str(OUT / "animation-debug-direct.png"), full_page=True)
                report["steps"].append("animation_debug_query_auto_open_PASS")
                print("ANIMATION_DEBUG_QUERY_PASS: ?anim=1 auto-open on exact released source", flush=True)
            report["status"] = ("PASS_CANONICAL_ALL_BASE_CLIPS_DRAWN"
                if report.get("multi_clip_status") == "PASS_ALL_BASE_CLIPS_DRAWN"
                else "PASS_CANONICAL_G_REAL_INPUT_AND_DRAW_LEGACY")
            print("CANONICAL_BASE_VISUAL_INPUT_AND_DRAW_PASS: status=%s no-query exact URL" %
                report["status"], flush=True)
        except Exception as exc:
            report["status"] = "FAIL"
            report["reason"] = str(exc)
            try:
                page.screenshot(path=str(OUT / "failure.png"), full_page=True)
            except Exception:
                pass
            raise
        finally:
            report["browser_errors"] = errors
            (OUT / "result.json").write_text(json.dumps(report, indent=2))
            browser.close()

if __name__ == "__main__":
    main()
