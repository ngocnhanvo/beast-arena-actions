# 2026-11-30 — Agent-operated Skeleton Studio with shared GitHub project/character/animation documents

## Owner requirement
Owner rejected the static-site/browser-local restriction as a complete collaboration model: ChatGPT or ANY authorized AI should be able to act on the entire Skeleton Studio system on behalf of the owner rather than asking owner to click every preset import or manually send generated screenshots/JSON. Keep previous Frame/Joints/free stance/depth and user-editable browser UI, approved Physics V2 game unchanged, and autocheck:false.

## Prework and exact baseline
- Read PRIVATE AGENTS.md, docs/START_HERE.md, latest PRIVATE cp00000048; PUBLIC AGENTS.md, docs/START_HERE.md, latest PUBLIC cp00000054, runbook, two repos' HEAD / workflow Actions.
- PRIVATE main HEAD `b8465c75515d`, untouched; private draft PR #22 not merged and separate from deployed Studio.
- PUBLIC baseline `8673ad715315` with editor RUN6 via Pages run #46368957115 / strict live #46368957052 both terminal SUCCESS. Pinned approved game source `fe2d0d12b8c372d016090137d96c2c330cedcfb9`, original preserved PCK size 1,061,492 bytes.
- GitHub connector permissions reported `push:true` on both repos this turn; PUBLIC workspace only was intentionally modified. Do not misreport PRIVATE connector as read-only.

## Architecture implemented (not a proposal only)
- **GitHub is canonical for agent-owned PUBLIC skeleton rig snapshots.** Manifest `static/skeleton-studio/agent-workspaces/index.json`, schema `beast-arena/skeleton-agent-workspaces-v1`. Stable entry `beast-arena/base-character/run` → JSON `agent-workspaces/beast-arena/base-character/run.json`, schema `beast-arena/skeleton-studio-v2`, 15 stable joints, 6 owner-unapproved FK/IK guidance poses, contact right F1/2, left F4/5. Source commits `725d13624a94` (run) and `16496a89a408` (manifest).
- Generic agent operations: add/edit/remove projects/characters/animations via manifest + JSON files, and edit all frame/joint/stance/contact/z-order fields by updating the document with previously read blob SHA. Agent may use any authorized GitHub connector/GitHub App; no need to control user's mouse/browser localStorage. Full contract `docs/architecture/SKELETON_AGENT_WORKSPACE_PROTOCOL.md` commit `33a41b88da36`.
- Existing Studio local library extended with `SkeletonLibrary.importAgentEntry` and `activeNames` to create/open any named project/character/clip while preserving unrelated local documents; commit `a9a6aa069ab8`.
- Editor exposes `SkeletonStudioAgentBridge.validate/getCurrent/getLocation/applyRemote` with fail-closed persistence and undo; commit `027da7dd1f60`.
- `static/skeleton-studio/agent-sync.js` commit `6f3fa0a5fa1f`: same-origin manifest+document reads, explicit first import by owner, 30s visible-tab follow, local-vs-remote baseline conflict check, no silent overwrite, manual refresh, optional user-authorized GitHub Contents API PUT with fresh SHA and ephemeral memory-only fine-grained PAT (user never shares token in chat). Source provides no GitHub token. The separate manifest and documents are PUBLIC.
- Studio UI commit `8b045a0128d6`: new 00B GitHub AI workspace section with choose/open/follow/refresh and optional collapsed authenticated publish. Future GitHub Pages full-game build retains files (`cacb549db4d2`).
- Editor-only workflow `955c8a9a3081` validates public JSON structural contract, protects against private embedded imagery and restores exact approved Physics V2 PCK; packages HTML, 4 JS files, manifest and all agent-workspace JSON. Independent live HTTP verifier `ea65c0e616c9` checks manifest, files, source receipt. Subsequent `9367d1e0083e` removed fixed six-frame check; `812cf9fd0019` now checks a DYNAMIC manifest/sample of current published documents so any agent may create/delete/rename clips and change frame count.
- Documentation and future-agent discoverability: root PUBLIC AGENTS.md updated `92df7c50de1e`, runbook `e635679f0e13`, START_HERE `52e3a9eea9`, dedicated protocol.

## Terminal release evidence
- **Deploy:** [#46369782489](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46369782489) terminal SUCCESS, stage job 141683731585 and publish job 141683824317 both PASS. Stage actual log: `SKELETON_AGENT_WORKSPACE_VALID_PASS 1`, `SKELETON_STUDIO_SAFE_PAGES_PAYLOAD_READY`, `APPROVED_PHYSICS_V2_PCK_BYTES 1061492`; real GitHub Pages deploy for source `955c8a9a3081f6e465e4643d60a9ba255f5cb463`.
- **Strict live initial:** [#46369800969](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46369800969) terminal SUCCESS, job 141683754197. Logs showed Pages cache-propagation retries, then `PAGES_LIVE_EDITOR_PASS HTTP_200`, `PAGES_LIVE_EDITOR_JS_PASS`, `PAGES_LIVE_AGENT_JS_PASS`, `PAGES_LIVE_AGENT_INDEX_PASS`, `PAGES_LIVE_AGENT_RUN_PASS`, `PAGES_LIVE_LIBRARY_JS_PASS`, `PAGES_LIVE_GAME_PASS`, `PAGES_LIVE_RECEIPT_PASS`. Approved game unchanged.
- **Dynamic catalog live verification:** [#46369963280](https://github.com/ngocnhanvo/beast-arena-actions/actions/runs/46369963280) terminal SUCCESS, updated schema-agnostic validator at `812cf9fd0019`. This confirms hosted JSON and game receipt, NOT human browser interaction or full agent end-to-end integration acceptance.
- Native game E2E / image aesthetics were not run per `autocheck:false`; structural CI and real HTTP are separate technical gates.

## Safe usage
1. Owner opens the same `https://ngocnhanvo.github.io/beast-arena-actions/skeleton-studio/`. Select remote `Beast Arena / Base Character / run` in "00B Workspace chung với AI", click **Mở bản AI** once (confirm replacing only matching LOCAL clip), enable Follow (automatically on). This permission is required because existing localStorage cannot be silently modified and might hold owner-created work.
2. After initial link, any AI with GitHub write permission can update the canonical `run.json` directly; Pages deploys and the open tab detects the new revision. Unchanged local doc follows automatically. If owner has changed their clip and AI also updated, Studio warns and retains owner's work.
3. Optional reverse publish: user can explicitly push browser edits via a short-lived, repo-only fine-grained GitHub token in the collapsed UI; static Pages cannot provide OAuth/secure cloud writes otherwise. Export ZIP remains recommended. The agent cannot see unsynced owner local edits.
4. Other agents should read protocol and repo AGENTS.md. All published skeletons are PUBLIC, NOT private assets.

## Outstanding / next actions
- OWNER browser manual acceptance of Remote Open, Follow update, local conflict behavior, and optional authenticated publish; **not verified on owner's machine**.
- A private cloud workspace with login/OAuth and full automatic browser→server saves is NOT implemented; that requires a backend/GitHub OAuth App provisioned by owner. Current design offers an optional short-lived PAT in browser and connector-based AI writes, not zero-setup two-way private sync.
- PRIVATE Skeleton Studio draft PR #22 is still not merged/synced; Private game artwork, physics and canonical `/physics-v2/` release deliberately untouched.
- If owner wants "AI can move my mouse" instead of direct data edits, use ChatGPT Work/Computer Use; no such cloud-browser session was actually executed here. Direct JSON writes already cover the editor's data model and are less fragile.

**Trạng thái: PARTIAL — source/live Pages verified; owner UI acceptance, Private draft sync and authenticated private backend not completed.**
