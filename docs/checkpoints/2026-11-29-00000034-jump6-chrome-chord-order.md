# 2026-11-29 — Jump6 Browser F+G reliable overlap input
- Public child `46235978647`, PRIVATE source `67f3fa143a044c3f0c11cd667198915a10a36619`: source/real Godot and Pages PASS. Canonical Chrome failed BEFORE any jump: `JUMP6_CHROME_DEBUG_FAIL` showed `jump_events=0`, `accepted_punch_count=1`, `last_attack_id=light_punch`; G key was received. The synthetic **45ms F-lead** in previous browser harness was too long relative to the game simulator's seven physics tick chord window due runner scheduling and became a standalone F punch.
- Public browser harness fixed to send **G keydown then F keydown immediately** (without any artificial delay between), hold together 65ms, then release F and G. This represents overlapping real browser KeyboardEvents with fewer chances of F-alone timer expiry. All exact physical jump, absent phantom attack, six actual PixelView frames and landing invariants remain required.
- Public canary uses identical G-first chord. Private unchanged until next checkpoint-only source SHA; preserve previous failure artifacts.
  
**Trạng thái: PARTIAL — browser and release not yet verified.**
