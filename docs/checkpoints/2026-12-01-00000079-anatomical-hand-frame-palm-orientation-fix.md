# 2026-12-01 — PUBLIC checkpoint 00000079 — Anatomical hand geometry and palm-facing correction

## Evidence and confirmed root cause
Owner reviewed PUBLIC 00000078 on actual Pose Studio screenshot: hands look reversed, two open palms show their thumbs in implausible positions, and palm-up/down is unreliable. Source inspection of PUBLIC `static/pose-studio/index.html` confirms every hand style placed thumb at negative local Y while both arms/fingertips extend outward ±X. At palms-forward neutral, this puts the thumbs on the wrong side of both hands. The previous `setPalmFacing` also assumed an unverified fixed local +Z normal, ignored existing wrist Y/Z rotation, and reported "up/down" without comparing achieved world-facing direction. The initial hypothesis of needing to blindly flip only one side's Z is not sufficient; in the correctly mirrored fingers-out/thumb-up neutral T-pose both palm-front surfaces face local +Z (chiral left/right frames have opposite cross-product sign).

## Scoped source correction
- One anatomical per-side frame `HAND_ANATOMY`: right fingers -X, left fingers +X, both thumbs +Y, chirality opposite, actual local palm normal derived from fingers×thumb×chirality. Maintains same 15-joint rig and existing hand style/pose JSON data.
- Move thumb volume to +Y for fist/palm/chop/claw/point/relax on BOTH hands; open palm thumb is an actual upward pointing capsule, no longer the previous sideways/downward stub. No private art or third-party mesh imported.
- Add two faint inner-palm crease marks only on +Z side of open palm. This gives owner an unambiguous visible face distinction between palm and back; back remains smooth. Same wrists and pick meshes as before.
- Replace world facing solver: project world vertical into plane perpendicular to actual parent forearm X; transform target into parent coordinates; compute base palm normal after existing wrist Y/Z Euler rotations; solve local X angle, search equivalent ±360 candidates within the ON/OFF limit, and choose best legal boundary when outside. Actual resulting world palm normal dot world-up/down is checked before reporting success; when not achievable (including near-vertical arm) report limitation rather than falsely claiming up. Preserve existing Y/Z, selected shoulder/elbow, hard stops and manual per-frame persistence.
- No game scripts/assets, Private approved Base Idle12, PCK, or motion-workshop JSON schema changes. Pose Studio author-review preview only.

## Verification boundary and next
Static Pages gate and real hosted HTTP markers should require new anatomy, thumb position and accurate solver. `autocheck:false` means owner manually checks actual 3D look/drag against screenshot and approves or reports errors. Code deployment/HTTP is not a visual or biomechanical approval.
Next: wait until Pages and hosted live workflow terminal; record source SHA, run IDs, result, exact approved PCK hash. Owner selects Chưởng for each hand, displays straight T-pose/front, confirms both thumbs on top and inner-palm creases facing camera; then custom guard pose Ngửa/Úp, save frame and JSON, verify no flip anomalies.

**Trạng thái: PARTIAL — source committed/published evidence pending and owner visual acceptance not performed.**
