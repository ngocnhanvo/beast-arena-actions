# 2026-11-29 — Native 5/10/20/60 FPS predeploy gate and independent QA-only request

## Scope and approved source
- Private `ceff86e317138564aefd3e4a6b015a733e80ad90` adds REAL GDScript scarce-render test, production PixelView shared drawn-frame acknowledgement, and 48-tick grounded visual-only tail needed to display six Jump6 frames at 5FPS. Physical 60Hz jump, combat, shadow anchor, Idle12/Walk4/Punch4/Kick6/Jump6 art and original atlas SHA unchanged.
- Previously deployed canonical game remains on approved Private `6acfa78cd4ddad452e416d9baf7ac082e466814f`; NO new Pages deployment from this QA-only change.

## Fail-closed QA implementation
- Public `ci/native_sprite_qa_gate.py` and seven unittest cases reject unsafe path/symlink, wrong SHA, extra fields, implicit deploy intent and unsupported schema.
- New isolated `.github/workflows/native-sprite-low-fps-qa.yml` triggers ONLY a new `qa_requests/*.json` Public main push, verifies exact one newly added file and Private ancestry, checks out its exact immutable source, runs pinned real Godot native import and 5/10/20/60 FPS GDScript test. No Web export, Pages artifact, deployment, private release or public source upload. Does not contend in sprite release concurrency group.
- Existing approved sprite `.github/workflows/build.yml` now REQUIRES all four actual Godot sparse-render rates and `BASE_JUMP_LOW_FPS_NATIVE_PASS` BEFORE Web export/Pages. Chrome GPU/same-tab proof remains mandatory after deployment.
- Static `ci/validate.sh` checks non-deploy QA scope and strict pre-export ordering, and runs native QA gate adversarial tests.
- New Public CI config-only push must PASS 15-ish sec preflight with build/Pages SKIPPED, then a separate one-file QA request for Private `ceff86e3` must PASS native Godot; investigate any failures instead of weakening conditions.
- Unverified: actual native 5/10/20/60 result; 50% task-to-owner latency. No claim of DONE until terminal workflows, and no art change/release without owner instruction.

**Trạng thái: PARTIAL — chưa hoàn tất chạy thực tế và xác minh các workflow.**
