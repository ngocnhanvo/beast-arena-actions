"""Native sprite QA request must never be an implicit art release."""
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location(
    "native_sprite_qa_gate", Path(__file__).with_name("native_sprite_qa_gate.py"))
qa = importlib.util.module_from_spec(spec)
spec.loader.exec_module(qa)

SHA = "ceff86e317138564aefd3e4a6b015a733e80ad90"
NAME = "qa_requests/20261129-ceff86e3-jump6-native-slowfps.json"
DATA = {"schema_version": 1, "private_source_sha": SHA,
        "qa_scope": "LOW_FPS_NATIVE_NONDEPLOY"}


class NativeQaGateTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.file = self.root / NAME
        self.file.parent.mkdir(parents=True)
        self._save()

    def _save(self, value=None):
        self.file.write_text(json.dumps(DATA if value is None else value),
                             encoding="utf-8")

    def test_valid_immutable_native_only(self):
        self.assertEqual(qa.validate(self.root, NAME), SHA)

    def test_reject_wrong_prefix(self):
        invalid = NAME.replace("ceff86e3", "00000000")
        (self.root / invalid).write_text(json.dumps(DATA), encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "prefix"):
            qa.validate(self.root, invalid)

    def test_reject_mutated_or_short_sha(self):
        self._save(DATA | {"private_source_sha": "ceff86e3"})
        with self.assertRaisesRegex(ValueError, "40"):
            qa.validate(self.root, NAME)

    def test_reject_unapproved_release_or_export_scope(self):
        for mode in ("DEPLOY_PAGES", "OWNER_ART_APPROVED", "NATIVE_AND_WEB_RELEASE"):
            self._save(DATA | {"qa_scope": mode})
            with self.assertRaisesRegex(ValueError, "no deployment"):
                qa.validate(self.root, NAME)

    def test_reject_unknown_keys_and_bool_schema(self):
        self._save(DATA | {"deploy_pages": True})
        with self.assertRaisesRegex(ValueError, "exactly three"):
            qa.validate(self.root, NAME)
        self._save(DATA | {"schema_version": True})
        with self.assertRaisesRegex(ValueError, "schema"):
            qa.validate(self.root, NAME)

    def test_reject_symlink(self):
        other = self.root / "elsewhere.json"
        other.write_text(json.dumps(DATA))
        self.file.unlink()
        self.file.symlink_to(other)
        with self.assertRaisesRegex(ValueError, "symlink"):
            qa.validate(self.root, NAME)

    def test_reject_directory_escape(self):
        with self.assertRaisesRegex(ValueError, "expected one"):
            qa.validate(self.root, "../qa_requests/" + Path(NAME).name)


if __name__ == "__main__":
    unittest.main()
