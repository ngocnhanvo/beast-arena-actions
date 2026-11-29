"""The fast sprite gate rejects stale native tests and bad approved art pre-build."""
import hashlib
import importlib.util
import json
import struct
import tempfile
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location(
    "approved_sprite_gate", Path(__file__).parent / "approved_sprite_gate.py")
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)


class ApprovedSpriteGateTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.p = self.root / "experiments" / "physics_v2"
        art = self.p / "art" / "base"
        (self.p / "scripts").mkdir(parents=True)
        (self.p / "tests").mkdir(parents=True)
        art.mkdir(parents=True)
        clips = {}
        demo = []
        character = []
        native = []
        for slot, (constant, ident) in gate.SLOTS.items():
            clip = ident if slot in ("idle", "walk") else ("base_jump_6_owner_review" if slot == "jump" else "base_%s_%s_test" % (slot, 6 if slot == "kick" else 4))
            if slot in ("punch", "kick", "jump"):
                character.append('const %s: StringName = &"%s"' % (ident, clip))
                native.append('if actor.base_visual_contract_clip == &"%s":' % clip)
                if slot == "jump":
                    character.extend([
                        "const BASE_JUMP_SOURCE_FRAMES: int = 6",
                        "const BASE_JUMP_FRAMES: int = 4",
                    ])
            name = "base_%s_%s_80.png" % (slot, 6 if slot in ("kick", "jump") else 4)
            payload = self.png(720 if slot == "kick" else (480 if slot == "jump" else 320), 80)
            (art / name).write_bytes(payload)
            demo.append('const %s: Texture2D = preload("res://art/base/%s")'
                        % (constant, name))
            clips[clip] = {
                "atlas": "res://art/base/" + name,
                "grid": [6, 1] if slot in ("kick", "jump") else [4, 1],
                "cell_px": [120, 80] if slot == "kick" else [80, 80],
                "source_sha256": hashlib.sha256(payload).hexdigest(),
                "foot_contact_px": [[52, 77]] * 6 if slot == "kick" else [[40, 76]] * (6 if slot == "jump" else 4),
                "foot_contact_kind": ["grounded"] * (6 if slot in ("jump", "kick") else 4),
            }
            if slot == "jump":
                clips[clip]["playback_frame_indices"] = [0, 1, 2, 3]
        self.cfg = {
            "schema_version": 1,
            "runtime": {"auto_fit_to_silhouette": False,
                        "auto_scale_by_pose_height": False},
            "clips": clips
        }
        demo.append('"jump_drawn_frames" in demo and "jump_events" in demo and "jump_playback_frame_count" in demo')
        self.write("scripts/demo.gd", "\n".join(demo))
        self.write("scripts/character.gd", "\n".join(character))
        self.write("tests/character_visual_contract_smoke.gd", "\n".join(native))
        self.save()

    @staticmethod
    def png(w, h):
        # Structurally enough for stdlib PNG header and hash gate. No real art.
        return b"\x89PNG\r\n\x1a\n" + struct.pack(">I", 13) + b"IHDR" + (
            struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0))

    def write(self, relative, value):
        (self.p / relative).write_text(value)

    def save(self):
        self.write("art/base/character_scale_contract.json", json.dumps(self.cfg))

    def test_positive(self):
        result = gate.run(self.root)
        self.assertEqual(result["kick"]["frames"], 6)
        self.assertEqual(result["jump"]["frames"], 6)
        self.assertEqual(result["jump"]["playback_frames"], 4)
        self.assertEqual(result["jump"]["cell_px"], [80, 80])

    def test_jump_fifth_sixth_pose_forbidden(self):
        self.cfg["clips"]["base_jump_6_owner_review"]["playback_frame_indices"] = [0, 1, 2, 3, 4, 5]
        self.save()
        with self.assertRaisesRegex(ValueError, "ONLY original poses"):
            gate.run(self.root)

    def test_jump_runtime_playback_count_rejected(self):
        path = self.p / "scripts/character.gd"
        path.write_text(path.read_text().replace("BASE_JUMP_FRAMES: int = 4", "BASE_JUMP_FRAMES: int = 6"))
        with self.assertRaisesRegex(ValueError, "BASE_JUMP_FRAMES must be 4"):
            gate.run(self.root)

    def test_jump_asset_mutation_rejected_before_godot(self):
        path = self.p / "art/base/base_jump_6_80.png"
        path.write_bytes(self.png(480, 81))
        with self.assertRaisesRegex(ValueError, "dimensions"):
            gate.run(self.root)

    def test_jump_unpaired_binding_rejected(self):
        path = self.p / "scripts/demo.gd"
        path.write_text(path.read_text().replace("BASE_JUMP_ATLAS", "NO_JUMP_ATLAS"))
        with self.assertRaisesRegex(ValueError, "scene and character"):
            gate.run(self.root)

    def test_jump_missing_native_proof_rejected(self):
        path = self.p / "tests/character_visual_contract_smoke.gd"
        path.write_text(path.read_text().replace("&\"base_jump_6_owner_review\"", ""))
        with self.assertRaisesRegex(ValueError, "native test not asserting"):
            gate.run(self.root)

    def test_stale_kick2_literal_rejected_before_godot(self):
        path = self.p / "tests/character_visual_contract_smoke.gd"
        path.write_text(path.read_text() +
                        '\nif actor.base_visual_contract_clip == &"base_kick_2_old":')
        with self.assertRaisesRegex(ValueError, "stale native clip comparator"):
            gate.run(self.root)

    def test_edited_png_without_updated_approval_rejected(self):
        png = self.p / "art/base/base_kick_6_80.png"
        png.write_bytes(self.png(720, 81))
        with self.assertRaisesRegex(ValueError, "dimensions"):
            gate.run(self.root)

    def test_changed_pixels_or_binary_rejected(self):
        png = self.p / "art/base/base_kick_6_80.png"
        png.write_bytes(png.read_bytes() + b"new-art-content")
        with self.assertRaisesRegex(ValueError, "SHA-256"):
            gate.run(self.root)

    def test_invalid_support_rejected(self):
        self.cfg["clips"]["base_kick_6_test"]["foot_contact_px"].pop()
        self.save()
        with self.assertRaisesRegex(ValueError, "one grounded support"):
            gate.run(self.root)


if __name__ == "__main__":
    unittest.main()
