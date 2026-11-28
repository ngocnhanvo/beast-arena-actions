"""Fail-closed tests for one-file sprite release requests (no real GitHub/network)."""
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from io import BytesIO

spec = importlib.util.spec_from_file_location(
    "release_request_gate", Path(__file__).with_name("release_request_gate.py"))
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)

SOURCE = "51caca5f01da58f48434114596cc989f2c0c0ed0"
PATH = "release_requests/20261129-51caca5f-approved-kick4.json"
VALID = {
    "schema_version": 1, "private_source_sha": SOURCE,
    "approval_scope": "OWNER_REQUESTED_INGAME_REVIEW",
    "owner_request": "User authorized a safe redeploy of approved Kick4 for in-game verification.",
}


class FakeResponse:
    def __init__(self, result):
        self.stream = BytesIO(json.dumps(result).encode())

    def __enter__(self):
        return self.stream

    def __exit__(self, *_args):
        self.stream.close()


class ReleaseRequestTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.file = self.root / PATH
        self.file.parent.mkdir(parents=True)
        self.save()

    def save(self, data=None):
        self.file.write_text(json.dumps(data if data is not None else VALID), encoding="utf-8")

    def test_approved_request_valid(self):
        self.assertEqual(gate.validate_request(self.root, PATH)["sha"], SOURCE)

    def test_prefix_mismatch_fail(self):
        mismatched = "release_requests/20261129-00000000-approved-kick4.json"
        (self.root / mismatched).write_text(json.dumps(VALID))
        with self.assertRaisesRegex(ValueError, "prefix"):
            gate.validate_request(self.root, mismatched)

    def test_no_implicit_owner_approval(self):
        data = VALID | {"approval_scope": "DRAFT_ART"}
        self.save(data)
        with self.assertRaisesRegex(ValueError, "owner-directed"):
            gate.validate_request(self.root, PATH)

    def test_private_sha_must_be_full(self):
        self.save(VALID | {"private_source_sha": "51caca5f"})
        with self.assertRaisesRegex(ValueError, "40 lowercase"):
            gate.validate_request(self.root, PATH)

    def test_unknown_keys_forbidden(self):
        self.save(VALID | {"deploy_without_review": True})
        with self.assertRaisesRegex(ValueError, "four known"):
            gate.validate_request(self.root, PATH)

    def test_owner_request_required(self):
        self.save(VALID | {"owner_request": "yes"})
        with self.assertRaisesRegex(ValueError, "description"):
            gate.validate_request(self.root, PATH)

    def test_reject_symlink(self):
        other = self.root / "outside.json"
        other.write_text(json.dumps(VALID))
        self.file.unlink()
        self.file.symlink_to(other)
        with self.assertRaisesRegex(ValueError, "symlinked"):
            gate.validate_request(self.root, PATH)

    def test_reject_newline(self):
        self.save(VALID | {"owner_request": "User asks to review\nnew release"})
        with self.assertRaisesRegex(ValueError, "multiline"):
            gate.validate_request(self.root, PATH)

    def test_compare_ancestry_positive(self):
        gate.verify_reachable_on_private_main(
            SOURCE, "fake", opener=lambda *_args, **_kwargs: FakeResponse(
                {"status": "ahead", "base_commit": {"sha": SOURCE}}))

    def test_compare_private_main_diverged_fail(self):
        with self.assertRaisesRegex(ValueError, "not reachable"):
            gate.verify_reachable_on_private_main(
                SOURCE, "fake", opener=lambda *_args, **_kwargs: FakeResponse(
                    {"status": "diverged", "base_commit": {"sha": SOURCE}}))

    def test_compare_unexpected_base_sha_fail(self):
        with self.assertRaisesRegex(ValueError, "exact requested"):
            gate.verify_reachable_on_private_main(
                SOURCE, "fake", opener=lambda *_args, **_kwargs: FakeResponse(
                    {"status": "ahead", "base_commit": {"sha": "0"*40}}))


if __name__ == "__main__":
    unittest.main()
