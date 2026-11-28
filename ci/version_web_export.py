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
    } catch (error) {
      state.status = 'unverified';
      state.error = String(error);
      console.warn('Beast Arena release check:', error);
    } finally {
      checking = false;
    }
  }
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
