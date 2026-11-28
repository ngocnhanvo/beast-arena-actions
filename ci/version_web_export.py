#!/usr/bin/env python3
"""Version a Godot Web PCK; preserve legacy HTML compatibility.

Edits exported Web files only. No private sprites/source are saved in the
public pipeline repository or in GitHub Actions cache.
"""
import argparse
import hashlib
import json
import re
import shutil
from pathlib import Path

SHA40 = re.compile(r"[0-9a-f]{40}\Z")
RUN_ID = re.compile(r"[1-9][0-9]*\Z")
GUARD_MARKER = "<!-- BEAST_RELEASE_GUARD_V1 -->"


def freshness_script(release):
    const = json.dumps(release, separators=(",", ":"), ensure_ascii=True)
    script = r"""
<script>
(() => {
  'use strict';
  const THIS_RELEASE = RELEASE_JSON;
  const key = '__beast_rev';
  const state = window.__beastReleaseGuard = {
    release: THIS_RELEASE, status: 'checking', probes: 0
  };
  // Poll a tiny cache-bypassing manifest while the user is watching for a
  // newly approved sprite. Slow down in long-lived tabs to bound CDN traffic.
  // Do not poll a hidden tab; visibility/focus events already check instantly.
  const openedAt = Date.now();
  let lastCheckedAt = 0;
  let checking = false;
  async function check() {
    if (checking) return;
    checking = true;
    lastCheckedAt = Date.now();
    state.probes++;
    try {
      const url = new URL('./release.json', location.href);
      url.searchParams.set('_', Date.now() + '_' + Math.random().toString(36).slice(2));
      const response = await fetch(url.toString(), {cache: 'no-store'});
      if (!response.ok) throw Error('release manifest HTTP ' + response.status);
      const latest = await response.json();
      if (!latest || !/^[0-9a-f]{40}-[1-9][0-9]*$/.test(latest.revision)) {
        throw Error('Invalid release manifest');
      }
      const currentURL = new URL(location.href);
      if (latest.revision !== THIS_RELEASE.revision) {
        // Refuse to loop forever when the CDN continues serving stale HTML.
        if (currentURL.searchParams.get(key) === latest.revision) {
          throw Error('Stale CDN HTML for release ' + latest.revision);
        }
        state.status = 'updating';
        currentURL.searchParams.set(key, latest.revision);
        location.replace(currentURL.toString());
        return;
      }
      if (currentURL.searchParams.has(key)) {
        currentURL.searchParams.delete(key);
        history.replaceState(history.state, '',
          currentURL.pathname + currentURL.search + currentURL.hash);
      }
      state.status = 'current';
      state.lastVerifiedAt = new Date().toISOString();
    } catch (error) {
      state.status = 'unverified';
      state.error = String(error);
      console.warn('Beast Arena release check:', error);
    } finally {
      checking = false;
    }
  }
  // OWNER'S OWN DEVICE evidence, captured only after their explicit
  // Shift+F8 acknowledgement. No telemetry, uploads, cookies or tracking.
  // The local clock is untrusted: report its origin, never label this an
  // independently server-verified timestamp or artist approval.
  function ownerReceipt() {
    const proof = window.__beastCanonicalInputProof;
    const canvas = document.querySelector('canvas#canvas') || document.querySelector('canvas');
    const bounds = canvas && canvas.getBoundingClientRect();
    if (state.status !== 'current' || !proof || proof.ready !== true ||
        proof.source_sha !== THIS_RELEASE.source_sha || !bounds ||
        bounds.width < 100 || bounds.height < 100 || document.hidden) {
      return null;
    }
    return {
      schema: 1,
      evidence_type: 'OWNER_DEVICE_KEY_ACKNOWLEDGEMENT',
      observed_at_device_utc: new Date().toISOString(),
      timestamp_origin: 'device_clock_not_server_verified',
      source_sha: THIS_RELEASE.source_sha,
      pipeline_sha: THIS_RELEASE.pipeline_sha,
      build_run_id: THIS_RELEASE.build_run_id,
      immutable_pack: THIS_RELEASE.pack,
      immutable_pack_sha256: THIS_RELEASE.pack_sha256,
      manifest_status: state.status,
      manifest_last_verified_at_device_utc: state.lastVerifiedAt || null,
      game_ready: proof.ready === true,
      loaded_source_matches_manifest: proof.source_sha === THIS_RELEASE.source_sha,
      idle_drawn: (proof.idle_drawn_frames || []).length,
      walk_drawn: (proof.walk_drawn_frames || []).length,
      punch_drawn: (proof.punch_drawn_frames || []).length,
      kick_drawn: (proof.kick_drawn_frames || []).length
    };
  }
  function openOwnerReceipt() {
    const report = ownerReceipt();
    if (report) state.ownerReceipt = report;
    const existing = document.getElementById('__beast_owner_receipt');
    if (existing) existing.remove();
    const pane = document.createElement('section');
    pane.id = '__beast_owner_receipt';
    pane.setAttribute('role', 'dialog');
    pane.setAttribute('aria-label', 'Biên nhận phiên bản Beast Arena');
    pane.style.cssText = 'position:fixed;right:12px;top:12px;width:min(90vw,460px);max-height:85vh;overflow:auto;padding:16px;z-index:2147483647;background:#17202b;color:#fff;border:2px solid #9baec1;border-radius:10px;box-shadow:0 4px 30px #0008;font:14px/1.45 sans-serif';
    const title = document.createElement('div');
    title.textContent = report ?
      'Đã ghi nhận trên trình duyệt này (Shift+F8)' :
      'Game chưa xác minh phiên bản hoặc chưa hiển thị';
    title.style.cssText = 'font-weight:700;margin-bottom:8px';
    pane.appendChild(title);
    const details = document.createElement('textarea');
    details.readOnly = true;
    details.setAttribute('aria-label', 'Dữ liệu biên nhận có thể sao chép');
    details.value = report ? JSON.stringify(report, null, 2) :
      'Chưa có biên nhận. Mở tab game đang hiển thị, đợi tải hoàn tất rồi nhấn Shift+F8.';
    details.style.cssText = 'box-sizing:border-box;width:100%;min-height:190px;background:#f6f8fa;color:#18212a;border-radius:5px;padding:8px';
    pane.appendChild(details);
    const controls = document.createElement('div');
    controls.style.cssText = 'display:flex;gap:8px;margin-top:10px';
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = 'Sao chép biên nhận';
    copy.disabled = !report;
    copy.style.cssText = 'padding:8px;cursor:pointer';
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(details.value);
        copy.textContent = 'Đã sao chép';
      } catch (_error) {
        details.focus();
        details.select();
        copy.textContent = 'Hãy sao chép văn bản đã chọn';
      }
    });
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = 'Đóng';
    close.style.cssText = 'padding:8px;cursor:pointer';
    close.addEventListener('click', () => pane.remove());
    controls.appendChild(copy);
    controls.appendChild(close);
    pane.appendChild(controls);
    document.body.appendChild(pane);
  }
  window.addEventListener('keydown', event => {
    if (event.code === 'F8' && event.shiftKey &&
        !event.altKey && !event.ctrlKey && !event.metaKey && !event.repeat) {
      event.preventDefault();
      event.stopPropagation();
      openOwnerReceipt();
    }
  }, {capture: true});
  check();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  window.addEventListener('focus', check);
  setInterval(() => {
    if (document.hidden) return;
    // First ten minutes: <=5s detection while awaiting a sprite release.
    // Thereafter: <=15s for long-lived foreground sessions.
    const ageMs = Date.now() - openedAt;
    const cadenceMs = ageMs < 600000 ? 5000 : 15000;
    if (Date.now() - lastCheckedAt >= cadenceMs) check();
  }, 5000);
})();
</script>
"""
    return GUARD_MARKER + "\n" + script.replace("RELEASE_JSON", const)


def patch_export(directory, source_sha, pipeline_sha, run_id):
    directory = Path(directory)
    if not SHA40.fullmatch(source_sha) or not SHA40.fullmatch(pipeline_sha):
        raise ValueError("Both source and pipeline SHA must be exactly 40 lowercase hex")
    if not RUN_ID.fullmatch(run_id):
        raise ValueError("Build run ID must be a positive integer")
    html_path = directory / "index.html"
    pck_path = directory / "index.pck"
    if not html_path.is_file() or not pck_path.is_file():
        raise ValueError("Web export missing index.html or index.pck")
    source = html_path.read_text(encoding="utf-8")
    if GUARD_MARKER in source:
        raise ValueError("Refusing to patch an already-versioned export")
    match = re.search(r"\bconst\s+GODOT_CONFIG\s*=\s*", source)
    if not match:
        raise ValueError("Missing Godot Web export config")
    try:
        cfg, end = json.JSONDecoder().raw_decode(source[match.end():])
    except (ValueError, TypeError) as exc:
        raise ValueError("Unexpected Godot Web config format") from exc
    if not isinstance(cfg, dict) or not isinstance(cfg.get("executable"), str):
        raise ValueError("Invalid executable config")
    digest = hashlib.sha256(pck_path.read_bytes()).hexdigest()
    immutable = "index.%s.pck" % digest[:20]
    if (directory / immutable).exists():
        raise ValueError("Versioned PCK already exists in Web build")
    head = re.search(r"</head\s*>", source, re.IGNORECASE)
    if not head:
        raise ValueError("Missing Web HTML head")
    revision = "%s-%s" % (source_sha, run_id)
    release = {
        "schema": 1, "revision": revision, "source_sha": source_sha,
        "pipeline_sha": pipeline_sha, "build_run_id": run_id,
        "pack": immutable, "pack_sha256": digest
    }
    cfg["mainPack"] = immutable
    sizes = cfg.get("fileSizes")
    if isinstance(sizes, dict):
        sizes[immutable] = pck_path.stat().st_size
    serialized = json.dumps(cfg, separators=(",", ":"), ensure_ascii=True)
    start = match.end()
    source = source[:start] + serialized + source[start + end:]
    head = re.search(r"</head\s*>", source, re.IGNORECASE)
    source = source[:head.start()] + freshness_script(release) + source[head.start():]
    # Keep index.pck for old cached HTML; versioned HTML uses only new pack.
    shutil.copyfile(pck_path, directory / immutable)
    html_path.write_text(source, encoding="utf-8")
    (directory / "release.json").write_text(
        json.dumps(release, indent=2) + "\n", encoding="utf-8")
    print("BEAST_VERSIONED_PCK_PASS source=%s revision=%s pack_sha256=%s"
          % (source_sha, revision, digest))
    return release


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dir", required=True)
    parser.add_argument("--source-sha", required=True)
    parser.add_argument("--pipeline-sha", required=True)
    parser.add_argument("--run-id", required=True)
    args = parser.parse_args()
    patch_export(args.dir, args.source_sha, args.pipeline_sha, args.run_id)


if __name__ == "__main__":
    main()
