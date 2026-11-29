"""Independent live-owner Animation Debug UI browser test, no deploy or script shortcuts.

Runs on exactly the current Pages URL with ?anim=1. Clicks the real Godot
UI through the browser canvas and read-only proofs, not Godot method injection.
"""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

URL = "https://ngocnhanvo.github.io/beast-arena-actions/physics-v2/"
OUT = Path("playwright-report/animation-debug")
OUT.mkdir(parents=True, exist_ok=True)

def check(page, predicate, timeout=15000):
    return page.wait_for_function(
        "() => {const d=window.__beastAnimationDebug;"
        "return d && (" + predicate + ") ? d : false;}", timeout=timeout).json_value()

def click(page, canvas, name):
    d = check(page, "d.buttons && Array.isArray(d.buttons." + name + ") && d.buttons." + name + ".length===2")
    x, y = d["buttons"][name]
    w, h = d["viewport_size"]
    rect = canvas.bounding_box()
    assert rect is not None
    scale = min(rect["width"] / w, rect["height"] / h)
    px = rect["x"] + (rect["width"] - w * scale) / 2 + x * scale
    py = rect["y"] + (rect["height"] - h * scale) / 2 + y * scale
    page.mouse.click(px, py)
    return px, py

def main():
    report = {"url":URL + "?anim=1", "steps":[]}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, args=[
            "--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
        page = browser.new_page(viewport={"width":1200,"height":800})
        errors = []
        page.on("pageerror", lambda e:errors.append(str(e)))
        try:
            response=page.goto(URL+"?anim=1",wait_until="domcontentloaded",timeout=55000)
            assert response and response.status == 200
            canvas=page.locator("canvas#canvas").first
            if not canvas.count():
                canvas=page.locator("canvas").first
            canvas.wait_for(state="visible",timeout=120000)
            state=check(page,"d.available && d.open && d.panel_visible && d.mode==='slow' && d.speed_percent===25 && d.physics_wall_hz===15 && d.time_scale===0.25",120000)
            assert state["source_sha"] == "bfc96f8811488647ea0aadee226e0c6f26b9abae", "Wrong source loaded on Pages"
            report["steps"].append("direct_query_opens_25pct_debug_on_correct_live_source")
            page.screenshot(path=str(OUT/"direct-open-25pct.png"),full_page=True)
            guard=page.wait_for_function("() => window.__beastReleaseGuard?.status==='current' && window.__beastReleaseGuard?.release || false", timeout=30000).json_value()
            assert guard["source_sha"] == state["source_sha"]
            report["release"]=guard
            click(page,canvas,"frame_mode")
            check(page,"d.mode==='frame' && d.game_paused && d.frame_count>0")
            report["steps"].append("click_frame_mode_freezes_game")
            # The source contract has Idle first and Jump last. Up wraps
            # to jump when selecting from Idle. This changes only preview.
            page.keyboard.press("ArrowUp")
            check(page,"d.clip==='Jump' && d.frame_count===4 && d.source_frame===0")
            for idx in [1,2,3]:
                click(page,canvas,"next")
                check(page,f"d.source_frame==={idx} && d.frame==={idx+1}")
            click(page,canvas,"next")
            check(page,"d.frame===4 && d.source_frame===3")
            report["steps"].append("jump4_first_four_original_source_frames_only")
            page.screenshot(path=str(OUT/"jump-frame-4.png"),full_page=True)
            click(page,canvas,"prev")
            check(page,"d.source_frame===2")
            click(page,canvas,"slow_mode")
            check(page,"d.mode==='slow' && !d.game_paused && d.time_scale===0.25")
            click(page,canvas,"close")
            check(page,"!d.open && !d.panel_visible && !d.game_paused && d.time_scale===1 && d.physics_wall_hz===60")
            report["steps"].append("pointer_buttons_restore_100pct_normal_60hz")
            # Canonical URL must stay normal, with opt-in panel available.
            page.goto(URL,wait_until="domcontentloaded",timeout=55000)
            check(page,"d.available && !d.open && !d.panel_visible && d.physics_wall_hz===60",120000)
            report["steps"].append("canonical_no_query_remains_normal")
            assert not errors,repr(errors)
            report["status"]="PASS"
            print("ANIMATION_DEBUG_LIVE_CHROMIUM_PASS: ?anim=1, actual buttons, Jump4, restored 60Hz",flush=True)
        except Exception as exc:
            report["status"]="FAIL"
            report["reason"]=str(exc)
            try:
                report["debug"]=page.evaluate("window.__beastAnimationDebug || null")
                page.screenshot(path=str(OUT/"failure.png"),full_page=True)
                print("ANIMATION_DEBUG_LIVE_DEBUG="+json.dumps(report["debug"]),flush=True)
            except Exception:
                pass
            raise
        finally:
            report["page_errors"]=errors
            (OUT/"result.json").write_text(json.dumps(report,indent=2))
            browser.close()

if __name__=="__main__":
    main()
