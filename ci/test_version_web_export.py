"""Verify Web PCK versioning without loading any private game assets."""
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

module_path = Path(__file__).parent / "version_web_export.py"
spec = importlib.util.spec_from_file_location("version_web_export", module_path)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
SHA = "a" * 40
PIPE = "b" * 40


class ExportVersionTests(unittest.TestCase):
    def fixture(self, root, html=None):
        target = root / "physics-v2"
        target.mkdir()
        (target / "index.pck").write_bytes(b"synthetic-game-package-only")
        (target / "index.html").write_text(html or (
            '<html><head></head><body><canvas id="canvas"></canvas>'
            '<script>const GODOT_CONFIG = {"executable":"index",'
            '"fileSizes":{"index.pck":26}};const engine=new Engine(GODOT_CONFIG);'
            '</script></body></html>'))
        return target

    def test_export_versioned_and_legacy_retained(self):
        with tempfile.TemporaryDirectory() as temp:
            t = self.fixture(Path(temp))
            release = module.patch_export(t, SHA, PIPE, "123")
            self.assertEqual(release["revision"], SHA + "-123")
            self.assertEqual(json.loads((t / "release.json").read_text()), release)
            self.assertEqual((t / release["pack"]).read_bytes(),
                             (t / "index.pck").read_bytes())
            content = (t / "index.html").read_text()
            self.assertIn('"mainPack":"' + release["pack"] + '"', content)
            self.assertIn("new URL('./release.json', location.href)", content)
            self.assertIn("location.replace(currentURL.toString())", content)
            self.assertIn("history.replaceState(history.state", content)
            self.assertIn("visibilitychange", content)
            self.assertIn("setInterval(", content)
            self.assertIn("const cadenceMs = ageMs < 600000 ? 5000 : 15000", content)
            self.assertIn("if (document.hidden) return;", content)
            self.assertIn("if (Date.now() - lastCheckedAt >= cadenceMs) check();", content)
            self.assertIn("lastCheckedAt = Date.now()", content)
            self.assertIn("window.addEventListener('focus', check)", content)
            self.assertIn("event.code === 'F8' && event.shiftKey", content)
            self.assertIn("OWNER_DEVICE_KEY_ACKNOWLEDGEMENT", content)
            self.assertIn("timestamp_origin: 'device_clock_not_server_verified'", content)
            self.assertIn("observed_at_device_utc: new Date().toISOString()", content)
            self.assertIn("game_ready: proof.ready === true", content)
            self.assertIn("manifest_last_verified_at_device_utc", content)
            self.assertIn("source_sha: THIS_RELEASE.source_sha", content)
            self.assertIn("navigator.clipboard.writeText(details.value)", content)
            self.assertIn("pane.remove()", content)
            self.assertIn("if (document.hidden) return;", content)
            self.assertIn("document.addEventListener('visibilitychange'", content)
            self.assertNotIn("}, 30000);", content)
            self.assertIn("new Engine(GODOT_CONFIG)", content)
            with self.assertRaises(ValueError):
                module.patch_export(t, SHA, PIPE, "123")

    def test_invalid_export_or_revision_fails_closed(self):
        with tempfile.TemporaryDirectory() as temp:
            t = self.fixture(Path(temp), "<html><head></head><body></body></html>")
            with self.assertRaises(ValueError):
                module.patch_export(t, SHA, PIPE, "123")
            self.assertEqual(len(list(t.glob("*.pck"))), 1)
            with self.assertRaises(ValueError):
                module.patch_export(t, "oops", PIPE, "123")


if __name__ == "__main__":
    unittest.main()
