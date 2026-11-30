# 2026-11-30 — PUBLIC checkpoint 00000073 — Base Idle12 draft authored inside 3D Pose Studio
## User instruction
Owner approved the new 3D Pose Studio interaction and asks for the actual Base Character Idle authored **from that tool**, not a new unrelated image or the previous 15-part 2D skeleton workflow. Keep original approved PRIVATE Idle12 and current game unchanged.

## Source reference and planned visual contract
Reviewed private owner-approved original Idle screenshot, not published: bald blank-faced large head with ears, no eyes/nose/mouth, peach rounded smooth outlines, substantial upper body/arms/legs, dark short pants, bare toes, 3/4 angled guard stance; near fist by chin and far fist lower. Stance wide and crouched; silhouette height within same standing 80px presentation contract. No source pixels transferred to public source.

## Code change
In PUBLIC \`static/pose-studio/index.html\` only, rebuild the existing procedural mannequin into a DRAFT chibi fighter using original lofted torso and dark shorts, larger faceless head, independent ears, fuller arms/legs, barefoot toes and two raised fists. Deterministic \`idleStance()\` + \`idleBreath(t)\` keeps hips/knees/ankles/root static throughout a gentle 2s inhale/exhale; chest/spine/head shift subtly. Pose Studio now opens on Base Idle12 and plays automatically. Preserve T-pose and other exploratory presets. Browser author can pause, rotate camera, click any of 15 joints and edit gizmo or XYZ. Add two export buttons: one sheet of 12 HD 480px frames (4×3) and one 12×80 80px atlas for gameplay-scale visual review. Camera locked to 3/4, fixed dimensions, no recentering per frame; original game sprites are untouched.

This remains **separate procedural 3D geometry**, not a deformation-quality skinned GLB, not hand-drawn source, not a replacement for approved original Idle, and not art approved. No private art pixels in PUBLIC. User requested to try first; do not deploy an edited game PCK or release new frames without owner approval.

## Verification and next
Technical gate: current static Pages deployment copies \`static/pose-studio/index.html\` into separate \`/pose-studio/\`, preserving original \`/physics-v2/index.pck\` exact SHA256 \`d2a34cf5c25a1ad369f20780902174042908db537a4d7af1a7b4b11743495626\`. Existing public workflow performs static gate and hosted HTTP check. User \`autocheck:false\`: owner to assess visible art and motion on actual browser; no autonomous visual retry or owner approval.

Next: verify stage + publish + live workflows to TERMINAL, record SHA/run/log evidence, ask owner to open \`https://ngocnhanvo.github.io/beast-arena-actions/pose-studio/\`, compare silhouette and guard with approved Idle, then choose whether to construct licensed continuous-skinned 3D base and export production sprites.

**Trạng thái: PARTIAL — 3D Base Idle12 artist DRAFT; owner review and game integration remain pending.**

## TERMINAL result (2026-11-30)
- Source art/UI: PUBLIC `e659dbb5e8d5a499b64a376501f1453317107778`. CI live contract improvement `91650c6fb82846b905182dc4910dd3928c2b4e27`.
- Editor-only Pages [#46453938888](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46453938888): stage/publish COMPLETED SUCCESS. Static game PCK SHA unchanged.
- New strict actual hosted [#46454086989](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46454086989): COMPLETED SUCCESS; log `PAGES_LIVE_POSE3D_PASS HTTP_200 bytes_checked=24872`, game/receipt HTTP200 and `SKELETON_STUDIO_LIVE_PASS_AND_GAME_PRESERVED`. This verifier specifically checks `idleBreath(t)`, `exportIdleSheet(tile)`, startup Idle and both export buttons; older generic hosted #46453938946 was insufficient for new Idle contract.
- PUBLIC CI config [#46454087040](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46454087040): TERMINAL SUCCESS (Godot export intentionally skipped for docs/CI only).
- Browser visual/real 3D skin and motion signoff: NOT RUN because owner `autocheck:false`. Approved original game untouched. **Trạng thái: PARTIAL — preview deployed; artist-owner review and sprite/game integration pending.**
