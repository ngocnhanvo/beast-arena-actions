# 2026-12-01 — PUBLIC checkpoint 00000081 — Fix actual right-elbow handedness behind owner screenshot

## Actual owner evidence / failure
Owner sent three screenshots at the same side camera angle: fist guard shows awkward rectangular right hand, rotating wrist switches to a long straight blade shape, and open palm shows fingers visibly extending diagonally outward rather than a natural opposing guard. Owner suspects right hand was cloned from left. This is *partly* supported: both hands are created by the same procedural builder with `dir` mirror, which is legitimate if the skeleton joints are mirrored correctly. After inspecting **actual** PUBLIC source, the root error is stronger and specific: the two upper/forearm rest directions are RIGHT local -X and LEFT local +X, yet `JOINT_LIMITS` restricted BOTH elbows to Z=[0,155] and every right-arm guard/walk/punch sample used positive elbow bend. Equal sign does NOT produce mirrored elbow flexion: right forearm is rotated behind/sideways while left bends naturally. Earlier fixes only addressed mesh thumb and wrist roll, not this parent hinge error.

## Correct handed rig and motions
- RIGHT elbow local hinge is Z=[-155,0], LEFT elbow remains Z=[0,155]. Shoulders and wrist geometry/real palm normals are unchanged, as the owner said the LEFT hand was okay.
- Update RIGHT elbow in `guardPose` from +150 to -150; walk/run from +95 to -95; punch changes from `150-141*hit` to `-150+141*hit`. The elbow should bend inward/up on the right, mirrored against left, not rotate past the body. Keep right/left hand-style mesh library, palm-up controls and wrist ±125 limits.
- Existing JSON pose/clip schema remains `beast-arena/pose-studio-3d-v2`. New exports include `rigProfile="beast-arena/rig-elbows-mirrored-v1"` and jointLimitsProfile v2. On loading an older v1/v2 JSON *without this marker*, the importer converts positive rightElbow Z degrees to negative across currentPose, custom base, all baked motion frames and saved overrides. This is an explicit corrective migration with user status feedback, not silent loss; left-side and hand-style data untouched. New JSON avoids double conversion on subsequent loads.
- Mark technical delivery explicitly in PUBLIC editor-only Pages stage and actual hosted HTTP verifier: right/left elbow limit signs, updated guard/walk/punch samples and importer. No PRIVATE pixels/game/PCK or deployed game scene modified.

## Scope and owner's review
The correction is to the **real articulated parent skeleton** instead of blindly rotating a right-hand mesh or stretching right wrist beyond its hard stop. If owner has a manually customized old right elbow pose, import conversion will change the visual pose deliberately to correct the old invalid mirrored hinge; user may adjust afterward and save upgraded JSON. Dynamic 3D guard poses are still review DRAFT, not approved physical motion or game sprite. `autocheck:false`: owner checks the visual right/left elbow and wrist in-browser; technical CI cannot approve it.

## Follow-up
Wait for both PUBLIC Pages editor-only and strict hosted runs terminal, record exact source SHA, run IDs, actual HTTP and unchanged game SHA256. Owner opens studio, chooses T-pose with both hands Chưởng, bends both elbows by mirrored signs and inspects thumbs/palm creases. Then Idle/Đấm/Đi bộ; compare owner screenshots. If still looks wrong, adjust real mesh geometry based on owner-provided image rather than flipping arbitrarily.

**Trạng thái: PARTIAL — code staged and committed; deploy and owner screenshot signoff pending.**
