#!/usr/bin/env python3
"""Fast, stdlib-only consistency gate for the approved Base sprite in PRIVATE source.

Do not write/approve artwork. Fail BEFORE downloading Godot or importing 3D
scenes when runtime, native test or artist asset metadata still refer to old
sprite clips. GitHub Public logs receive hashes/filenames only, NEVER pixels.
"""
import argparse
import hashlib
import json
import re
import struct
from pathlib import Path

SLOTS = {
    "idle": ("BASE_ATLAS", "idle_guard_front"),
    "walk": ("BASE_WALK_ATLAS", "base_walk_4_approved"),
    "punch": ("BASE_PUNCH_ATLAS", "BASE_PUNCH_CLIP"),
    "kick": ("BASE_KICK_ATLAS", "BASE_KICK_CLIP"),
}
PNG_MAGIC = b"\x89PNG\r\n\x1a\n"


def need(condition, message):
    if not condition:
        raise ValueError(message)


def active_clip(slot, source):
    fallback = SLOTS[slot][1]
    if not fallback.startswith("BASE_"):
        return fallback
    pattern = r'const\s+' + re.escape(fallback) + r'\s*:\s*StringName\s*=\s*&"([^"]+)"'
    found = re.search(pattern, source)
    need(found is not None, slot + ": runtime " + fallback + " missing")
    return found.group(1)


def atlas_path(slot, demo):
    constant = SLOTS[slot][0]
    match = re.search(
        r'const\s+' + re.escape(constant)
        + r'\s*:\s*Texture2D\s*=\s*preload\("([^"]+)"\)', demo)
    need(match is not None, slot + ": demo must preload the active original artwork")
    return match.group(1)


def png_details(path):
    header = path.read_bytes()
    need(header[:8] == PNG_MAGIC and header[12:16] == b"IHDR" and
         len(header) >= 26, str(path) + ": invalid PNG IHDR")
    width, height = struct.unpack(">II", header[16:24])
    need(width > 0 and height > 0, str(path) + ": empty PNG image")
    need(header[25] == 6, str(path) + ": native sprite must be RGBA PNG (color type 6)")
    return (width, height), hashlib.sha256(header).hexdigest()


def run(game_root):
    p = Path(game_root) / "experiments" / "physics_v2"
    art = p / "art" / "base"
    cfg_path = art / "character_scale_contract.json"
    contract = json.loads(cfg_path.read_text(encoding="utf-8"))
    need(contract.get("schema_version") == 1, "character-scale contract unsupported")
    runtime = contract.get("runtime", {})
    need(runtime.get("auto_fit_to_silhouette") is False and
         runtime.get("auto_scale_by_pose_height") is False,
         "approved sprite cannot use silhouette auto-fit or per-pose resizing")
    clips = contract.get("clips", {})
    demo = (p / "scripts" / "demo.gd").read_text(encoding="utf-8")
    character = (p / "scripts" / "character.gd").read_text(encoding="utf-8")
    native_test = (p / "tests" / "character_visual_contract_smoke.gd").read_text(encoding="utf-8")
    native_without_comments = "\n".join(
        line.split("#", 1)[0] for line in native_test.splitlines())
    source_without_comments = "\n".join(
        line.split("#", 1)[0] for line in character.splitlines())
    result = {}
    for slot in SLOTS:
        clip = active_clip(slot, character)
        need(clip in clips, slot + ": runtime clip " + clip + " absent from scale contract")
        entry = clips[clip]
        path = atlas_path(slot, demo)
        need(path.startswith("res://art/base/") and path.endswith(".png") and
             ".." not in path, slot + ": unsafe/missing atlas path")
        need(entry.get("atlas") == path,
             slot + ": demo atlas mismatch: " + path + " vs " + str(entry.get("atlas")))
        absolute = p / path.replace("res://", "")
        need(absolute.is_file(), slot + ": atlas file missing: " + path)
        size, actual_sha = png_details(absolute)
        cell = entry.get("cell_px", [])
        grid = entry.get("grid", [])
        need(isinstance(cell, list) and len(cell) == 2 and
             isinstance(grid, list) and len(grid) == 2, slot + ": grid/cell missing")
        count = int(grid[0]) * int(grid[1])
        need(count >= 1 and all(int(v) > 0 for v in cell + grid),
             slot + ": invalid positive frame geometry")
        expected = (int(cell[0]) * int(grid[0]), int(cell[1]) * int(grid[1]))
        need(size == expected,
             slot + ": native PNG dimensions " + str(size) +
             " != " + str(expected) + " from contract")
        need(actual_sha == entry.get("source_sha256"),
             slot + ": approved atlas SHA-256 mismatch; new art requires explicit "
             "metadata review (not a silent replacement)")
        pivots = entry.get("foot_contact_px", [])
        kinds = entry.get("foot_contact_kind", [])
        need(len(pivots) == count and len(kinds) == count,
             slot + ": need one grounded support point/semantic per whole-body cel")
        for i, pt in enumerate(pivots):
            need(isinstance(pt, list) and len(pt) == 2 and
                 0 <= float(pt[0]) <= int(cell[0]) and
                 0 <= float(pt[1]) <= int(cell[1]),
                 slot + ": invalid grounded support at cel " + str(i))
            need(bool(kinds[i]), slot + ": foot-contact semantic missing at cel " + str(i))
        if slot in ("kick", "punch"):
            # The old Kick2-vs-Kick4 failure was a stale literal used in the
            # native sampling comparator; reject it in <0.2s, not after CI.
            keys = re.findall(r'&"(base_' + slot + r'_[A-Za-z0-9_]+)"',
                              native_without_comments)
            need(clip in keys,
                 slot + ": native test not asserting current runtime clip " + clip)
            need(all(k == clip for k in keys),
                 slot + ": stale native clip comparator: " + repr(sorted(set(keys))) +
                 " != " + clip)
            need(clip in source_without_comments,
                 slot + ": active clip missing from character runtime")
        result[slot] = {"clip": clip, "atlas": path, "frames": count,
                        "cell_px": cell, "sha256": actual_sha}
    need(int(result["kick"]["cell_px"][1]) == 80,
         "canonical user G test requires an 80-pixel native Kick cell")
    need(int(result["kick"]["frames"]) == 4,
         "current canonical 4-cel G test requires four actual authored Kick poses; "
         "update native+Chromium acceptance together for new frame counts")
    print("APPROVED_SPRITE_SOURCE_PREFLIGHT_PASS: " + ", ".join(
        "%s=%s/%scels" % (slot, item["clip"], item["frames"])
        for slot, item in result.items()))
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--game", required=True, help="PRIVATE source checkout root")
    args = parser.parse_args()
    try:
        run(args.game)
    except (ValueError, OSError, KeyError, TypeError) as exc:
        parser.exit(2, "APPROVED_SPRITE_SOURCE_PREFLIGHT_FAIL: " + str(exc) + "\n")
