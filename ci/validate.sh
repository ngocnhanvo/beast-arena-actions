#!/usr/bin/env bash
set -euo pipefail
test -f .github/workflows/build.yml
test -f ci/setup_godot.sh
test -f ci/install_templates.sh
test -f docs/SETUP.md
bash -n ci/validate.sh ci/setup_godot.sh ci/install_templates.sh
python3 -m unittest discover -s ci -p 'test_version_web_export.py' -v
python3 -m unittest discover -s ci -p 'test_approved_sprite_gate.py' -v
python3 -m unittest discover -s ci -p 'test_release_request_gate.py' -v
python3 -m unittest discover -s ci -p 'test_latest_approved_source.py' -v
python3 -m unittest discover -s ci -p 'test_dispatch_approved_sprite.py' -v
python3 -m unittest discover -s ci -p 'test_prepare_approved_sprite_release.py' -v
python3 -m unittest discover -s ci -p 'test_watch_approved_sprite_release.py' -v
# Guard the approved sprite release contract against regression.
python3 - <<'PY'
import pathlib, re
workflow = pathlib.Path(".github/workflows/build.yml").read_text()
pin = pathlib.Path("ci/sprite-release-source.sha").read_text().strip()
assert re.fullmatch(r"[0-9a-f]{40}", pin), "invalid pinned sprite SHA"
required = [
    'sprite_release:', 'private_source_sha:', 'deploy_pages:',
    'id: source-ref', 'ref: ${{ steps.source-ref.outputs.ref }}',
    'pipeline/ci/latest_approved_source.py --repo-root pipeline --verify-private-main', 'echo "ref=$REF" >> "$GITHUB_OUTPUT"',
    'if [[ "$GITHUB_EVENT_NAME" == "workflow_dispatch" && "$SPRITE_RELEASE" == "true" ]]',
    "group: ${{ github.event_name == 'schedule' && 'beast-arena-hourly-native-qa' || github.event_name == 'push' && 'beast-arena-public-config-qa' || 'beast-arena-public-ci' }}",
    'cancel-in-progress: false',
    'timeout-minutes: 35',
]
for term in required:
    assert term in workflow, "sprite release contract lost: " + term
print("SPRITE_RELEASE_SOURCE_PIN_CONTRACT_PASS")
PY
# Scheduled QA may inspect the latest PRIVATE main, but it must NEVER
# auto-publish unreviewed art to canonical Pages, even when auto-deploy
# repository variables are configured. Manual publication is opt-in only.
python3 - <<'PY'
from pathlib import Path
import re
w = Path(".github/workflows/build.yml").read_text()
block = re.search(r"      - name: Upload Web game as PUBLIC GitHub Pages artifact.*?(?=      - name: Upload to PRIVATE repo release)", w, re.S)
assert block is not None, "missing controlled Pages upload step"
upload = block.group(0)
required = "if: steps.change-gate.outputs.skip_build != 'true' && github.event_name == 'workflow_dispatch' && inputs.deploy_pages == true"
assert required in upload, "Pages upload must require explicit manual consent"
assert "github.event_name == 'schedule'" not in upload.split("if: ", 1)[1].split("\n", 1)[0], "schedule must not deploy Pages"
assert "vars.AUTO_DEPLOY_PAGES" not in upload.split("if: ", 1)[1].split("\n", 1)[0], "manual false must not be overridden by repo variable"
assert 'if [[ "$GITHUB_EVENT_NAME" == "schedule" && "$CACHE_HIT" == "true" ]]' in w
assert "PAGES_CACHE_HIT" not in w
# A CI / Playwright tooling push must neither rebuild nor deploy game.
assert "    if: github.event_name == 'workflow_dispatch' || github.event_name == 'schedule'" in w, "public config push must not build game"
assert "github.event_name == 'push' && 'beast-arena-public-config-qa'" in w, "config push must not block release queue"
assert "(github.event_name == 'push' || (github.event_name == 'workflow_dispatch' && inputs.deploy_pages == true))" not in upload, "config push must not deploy Pages"
print("PUBLIC_CONFIG_PUSH_PREFLIGHT_ONLY_PASS")
print("SCHEDULED_PRIVATE_MAIN_NONDEPLOY_CONTRACT_PASS")
# Hourly QA is a native test lane, not an export or Private release lane.
# Its own concurrency group prevents schedule runs delaying approved sprites.
assert "group: ${{ github.event_name == 'schedule' && 'beast-arena-hourly-native-qa' || github.event_name == 'push' && 'beast-arena-public-config-qa' || 'beast-arena-public-ci' }}" in w, "scheduled QA must not share sprite release queue"
def condition_for_step(name):
    matches = list(re.finditer(r"^      - name: " + re.escape(name) + r"\n(?P<body>.*?)(?=^      - name:|^  deploy-pages:|\Z)", w, re.M | re.S))
    assert len(matches) == 1, "missing or ambiguous protected step: " + name
    conditions = re.findall(r"^        if: (.+)$", matches[0].group("body"), re.M)
    assert len(conditions) == 1, "missing unique if for protected step: " + name
    return conditions[0]
native_only_skip = (
    "Restore cached full Godot 4.7.2 export templates (fallback or full lane)",
    "Install export templates only on both cache misses",
    "Validate cached/fresh export templates",
    "Export Web and Windows",
    "Export isolated Physics V2 Web preview (does not replace main game)",
    "Version Godot Web pack and add browser freshness guard",
    "Package compiled exports only",
    "Upload to PRIVATE repo release (optional)",
)
for name in native_only_skip:
    assert "github.event_name != 'schedule'" in condition_for_step(name), "hourly QA must skip export side effect: " + name
assert condition_for_step("Publish PUBLIC binary artifacts (explicit opt-in)") == "github.event_name == 'workflow_dispatch' && inputs.publish_public_artifacts == true"
for name in ("Import project headlessly (fail on script compile errors)", "Test original 12-cel Base fighter sprite and active 2v2 scene", "Test owner-approved four-cel Base walk with real grounded physics", "Test data driven V2 3D combat boxes and frame timeline"):
    assert "github.event_name != 'schedule'" not in condition_for_step(name), "hourly native QA test disabled: " + name
print("SCHEDULED_NATIVE_ONLY_NO_PRIVATE_RELEASE_CONTRACT_PASS")
PY
# Sprite-only Web template cache must never disable the full Windows build.
# Both cache misses must retain installer fallback and strict artifact check.
python3 - <<'PY'
from pathlib import Path
w = Path(".github/workflows/build.yml").read_text()
required = [
    "id: web-template-cache",
    "steps.lane.outputs.fastlane == 'true'",
    "beast-arena-public-godot-web-family-4.7.2-linux-v2",
    "steps.web-template-cache.outputs.cache-hit != 'true'",
    "steps.templates-cache.outputs.cache-hit != 'true'",
    "bash pipeline/ci/install_templates.sh",
    "test -s \"$HOME/.local/share/godot/export_templates/4.7.2.stable/$template\"",
    "beast-arena-public-godot-export-templates-4.7.2-linux-v1",
    "web_nothreads_release.zip",
    "web_nothreads_debug.zip",
    "web*.zip",
    "steps.lane.outputs.fastlane != 'true' || steps.web-template-cache.outputs.cache-hit != 'true'",
    "Export Web and Windows",
]
for term in required:
    assert term in w, "Godot template cache contract lost: " + term
print("GODOT_WEB_ONLY_CACHE_FALLBACK_CONTRACT_PASS")
PY
# Fail fast on Playwright syntax errors before costly private Godot import.
python3 -m py_compile ci/playwright_smoke.py ci/playwright_base_only.py ci/playwright_canonical_controls.py ci/playwright_live_tab_canary.py ci/release_request_gate.py ci/dispatch_approved_sprite.py ci/latest_approved_source.py ci/prepare_approved_sprite_release.py ci/watch_approved_sprite_release.py
if grep -R -nE '(ghp_|github_pat_|ghs_)[A-Za-z0-9_]{20,}' ci .github docs README.md; then
  echo "::error::Possible hardcoded GitHub credential."
  exit 1
fi
echo "Public CI configuration preflight OK."
