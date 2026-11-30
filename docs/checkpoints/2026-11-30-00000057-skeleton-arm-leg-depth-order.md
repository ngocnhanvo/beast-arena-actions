# 2026-11-30 — Skeleton Studio arm/leg depth order and canvas-adjacent control

## Owner observation and instruction
- Owner uploaded image `image(20261130-070942).png` showing crossing limbs at frame: orange/right arm currently appears UNDER orange/right leg, and blue/left leg must draw OVER blue/left arm from the chosen right-near camera view. Owner asked where depth can be changed.
- Prior per-bone control exists in right sidebar `05B / Thứ tự trước - sau theo góc nhìn` under `#boneLayer`, selected by clicking child joint/segment, with numeric depth -2..2 per frame. It was difficult to find and generic same-side depth accidentally relied on joint-list order.
- Exact desired default painting order for `nearSide:'right'`, from rear to front: LEFT ARM -2, LEFT LEG -1, GRAY CENTER 0, RIGHT LEG +1, RIGHT ARM +2. Anatomical R/L identity/color is unchanged. Left-near camera reverses symmetrically (right arm -2, right leg -1, center 0, left leg +1, left arm +2).

## Scoped changes
- PUBLIC `static/skeleton-studio/editor-v2.js`: commit `0fefbd4576ef` adds `boneGroup` hierarchy resolution rooted at right/left shoulders and knees, makes `defaultBoneLayer` arm-v-leg aware, preserves explicit per-frame `boneLayers` overrides, and supports quick editing one anatomical arm/leg group with one select and optionally applying to all frames. Custom child joints inherit the parent limb category where applicable. Follow-up `d547662bb4b6` shows calculated auto layer (-2/-1/+1/+2) in the quick dropdown.
- PUBLIC `static/skeleton-studio/index.html` commit `dd5a73a3ca25`: compact `quick-depth` toolbar immediately ABOVE canvas, dropdown for four limbs, current per-frame auto/override depth, button `Áp mọi frame` with confirmation and explicit legend. This complements, rather than removes, the detailed right-panel 05B. Reduced canvas vertical height by 65 px to keep stage/frame strip accessible.
- PUBLIC `.github/workflows/verify-skeleton-studio-live.yml` commit `65f83ebcfb78` now gates exact new HTML quick toolbar and JS order markers before live HTTP PASS.
- Existing remote `agent-workspaces/beast-arena/base-character/run.json` keeps its 6 poses (all `boneLayers:{}`), so all frames automatically get the new order on editor update without overwriting user-local changes or editing world contact positions.
- Source structural review: editor refers to 0 missing DOM IDs, 0 duplicate HTML IDs, new group classification places 3 bone segments per limb (-2, -1, +1, +2) on the existing core 15-joint rig. This is not owner visual acceptance; owner `autocheck:false`.
- PRIVATE code and approved Physics V2 PCK untouched. Agent workspace API and skin/combat unaffected.

## Deployment + evidence
- Earlier frame-strip viewport release cp00000056, editor deploy #46371256336 and strict HTTP #46371266225 terminal SUCCESS.
- Latest editor-only Pages deploy initially [#46371859713](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46371859713) on `d547662bb4b6` and strict hosted UI/JS verification [#46371859689](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46371859689). Confirm terminal and actual job steps before claim LIVE; stale Pages HTTP 200 without new markers must not pass.
- Owner manual check: refresh Studio; near camera orange/right. Confirm right orange arm overlays right orange leg, blue left leg overlays blue left arm, and gray torso remains between. Use quick toolbar above canvas to select limb group and set explicit -2..+2; `Áp mọi frame` propagates current group's selection after confirmation. Existing 05B still available for individual segment adjustments.
- No native art/game tests or owner visual pass; Private Studio draft PR #22 sync remains separate.

**Trạng thái: PARTIAL — chưa hoàn tất nghiệm thu hình ảnh trên thiết bị chủ dự án; CI/Pages evidence to record.**
