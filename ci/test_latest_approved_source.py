"""Test CI push source selection without network or real private artwork."""
import importlib.util
import json
import subprocess
import tempfile
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location(
    "latest_approved_source", Path(__file__).with_name("latest_approved_source.py"))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

OLD = "51caca5f01da58f48434114596cc989f2c0c0ed0"
NEW = "41fd9dfaa66ceb4090530f9042d066bace4f152f"


class LatestRequestTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        def command(*args):
            subprocess.run(["git", "-C", str(self.root), *args], check=True,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        self.command = command
        command("init", "-q")
        command("config", "user.email", "ci@example.test")
        command("config", "user.name", "CI Test")
        (self.root / "ci").mkdir()
        (self.root / "ci/sprite-release-source.sha").write_text(OLD + "\n")
        command("add", ".")
        command("commit", "-qm", "bootstrap")

    def add(self, sha, slug):
        folder = self.root / "release_requests"
        folder.mkdir(exist_ok=True)
        path = folder / ("20261129-" + sha[:8] + "-" + slug + ".json")
        path.write_text(json.dumps({
            "schema_version": 1, "private_source_sha": sha,
            "approval_scope": "OWNER_REQUESTED_INGAME_REVIEW",
            "owner_request": "Owner requested safe approved sprite in-game review."
        }))
        self.command("add", ".")
        self.command("commit", "-qm", "approved sprite")

    def test_bootstrap_fallback(self):
        self.assertEqual(module.resolve(self.root), OLD)

    def test_newest_request_not_stale_pin_or_docs(self):
        self.add(OLD, "kick4")
        self.add(NEW, "multi-clip")
        (self.root / "README.md").write_text("Documentation only")
        self.command("add", ".")
        self.command("commit", "-qm", "docs")
        self.assertEqual(module.resolve(self.root), NEW)

    def test_no_implicit_art_approval(self):
        self.add(NEW, "multi-clip")
        file = next((self.root / "release_requests").glob("*.json"))
        value = json.loads(file.read_text())
        value["approval_scope"] = "UNAPPROVED"
        file.write_text(json.dumps(value))
        self.command("add", ".")
        self.command("commit", "-qm", "tamper")
        # An edited request must not silently change approval provenance.
        # The latest ADDED request is read from checked-out content; it is
        # rejected if its current approval has been modified.
        with self.assertRaisesRegex(ValueError, "owner-directed"):
            module.resolve(self.root)


if __name__ == "__main__":
    unittest.main()
