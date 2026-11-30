# 2026-11-30 — PUBLIC checkpoint 00000076 — Custom pose as animation base + per-frame override editor
## Explicit owner approval and scope
After confirming that the previous Pose Studio reset user-edited joints on Play, the owner approved the hybrid approach: **first run from currently edited pose** (add preset motion offsets, no reset), then **bake and correct individual broken frames**. User now explicitly requests implementation. Preserve the approved Base Idle12 PRIVATE sprite and Physics V2 game unchanged. This is an isolated PUBLIC Pose Studio edit, not a game sprite release.

## Implementation
- `static/pose-studio/index.html`: "Đặt pose hiện tại làm gốc" and "Chạy từ pose đang chỉnh", selected motion buttons now retain a captured private `customBasePose`, and regular Play/scrubber use it instead of `poseFor()` resetting user edits.
- Source representation includes all 15 anatomical named joint Euler XYZ angles in **degrees**, root Y and spine 3D scale. `samplePreset(action,t)` temporarily evaluates the original procedural preset and restores the scene. `applyMotionDelta(base,sample,referenceAtZero)` composes the current pose with only motion changes relative to a stable t=0 reference; the owner-chosen pose is never overwritten. The existing hard joint limits remain enforced by `setBone`.
- `static/pose-studio/motion-workshop.js`: pure, standalone math module (pose copy/validation, additive delta, shortest-angle blend, selected frame override blend, safe import validation for 6/8/12 frame clips). No private art, network calls or third-party models.
- Separate Bake UI: selectable frame count 6/8/12, numbered frame strip, previous/next, save/remove manual frame overrides, warning before re-baking a clip that has manually edited frames. Changes auto-save on frame navigation or Play. Playing a baked clip interpolates between baked/overridden frames, not discrete snap frames.
- JSON `beast-arena/pose-studio-3d-v2` saves current pose, custom base, selected motion, every baked frame and sparse per-motion overrides. Older v1 single-pose JSON remains importable; imports never relax the user's current joint lock. Manual export of current clip native 80px atlas; previously available 12-frame HD/native Idle buttons remain.
- Editor-only Pages stage now explicitly includes the new external `motion-workshop.js` in the restore-approved-artifact copy allowlist; strict hosted HTTP workflow checks the exact module URL as well as custom-base, bake, and override UI markers. All original game resources remain guarded by exact immutable PCK hash gate.

## Notes and limitations
Current preset motions are artist-review demonstrations, not a verified gait/foot IK contract; adding offsets may hit hard-limit clamps. Baked frame edits preserve full body snapshots; they are reviewed by owner (`autocheck:false`), not automatically validated as correct art or physics. No raw PRIVATE art bytes in PUBLIC. Existing image export is review only, not accepted game art.

## Next
Observe editor-only Pages and strict live HTTP workflows to terminal; capture actual PASS/FAIL and logs including new module delivery and original game receipt. Owner manually checks: edit limb, "Chạy từ pose đang chỉnh", select walk, pause, Bake 8/12 frames, modify frame03, save, replay, export/reload JSON, confirm frame03 persists. If visible motion still illogical, owner makes per-frame overrides before any release.

**Trạng thái: PARTIAL — code committed pending terminal hosted proof and owner review.**