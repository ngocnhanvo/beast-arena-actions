# 2026-11-29 — Visible-tab release freshness polling: 5s initial / 15s sustained

## Observed problem
Current `ci/version_web_export.py` injects `setInterval(..., 30000)`. A browser tab already open on an approved sprite may discover a new Pages release as much as 30 seconds after it becomes available (apart from focus/visibility events). The latest verified approved Kick4 A/B had Public request-to-Chrome visible ~97s and real Pages reported success at 18:51:21 vs Chrome saw new content at 18:51:34 (~13.7s), so periodic freshness is a plausible contributor, NOT an established exclusive bottleneck; network/Godot startup also counts.

## Scoped experiment
Keep the exact existing immutable PCK, `release.json` cache-no-store fetch, stale-HTML loop detection, source/run ID and user canonical no-query URL. For a visible tab first ten minutes after opening, check every 5s; after ten minutes, check every 15s. Hidden tabs skip timers, focus and visibility-change check immediately. Requests never overlap: `checking` prevents concurrent GETs. No new source sprite/artwork, physics or gameplay changes. Source `ci/version_web_export.py`, test `ci/test_version_web_export.py` assert cadence, tab hidden guard, no legacy 30s timer. This affects only newly exported HTML; pre-existing game HTML may retain old cadence until next version load.

## Success gates
Run full Public CI native/Pages/Chromium first, then one new unchanged Kick4-only approved request for real pre-opened Chrome. Both workflow runs must finish terminal, actual hashed PCK downloaded, source/run ID and all G 4 phases validated; measure Pages success to Chrome visible against prior ~13.7s and request to visible against prior ~97s. Never claim actual owner's device or 50% new-art task-to-owner latency from this canary.

**Trạng thái: PARTIAL — đang chờ actual CI và đo live-tab.**
