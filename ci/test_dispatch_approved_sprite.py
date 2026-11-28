"""No-network adversarial tests: early dispatch must never double publish."""
import importlib.util
import json
import tempfile
import unittest
from io import BytesIO
from pathlib import Path

spec = importlib.util.spec_from_file_location(
    "dispatch_approved_sprite", Path(__file__).with_name("dispatch_approved_sprite.py"))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
SHA = "51caca5f01da58f48434114596cc989f2c0c0ed0"


class DispatchTests(unittest.TestCase):
    def test_identifies_only_new_matching_sha_and_main(self):
        known = {20, 21}
        runs = [
            dict(id=20, event="workflow_dispatch", head_branch="main",
                 display_title="Sprite release "+SHA),
            dict(id=22, event="workflow_dispatch", head_branch="main",
                 display_title="Sprite release "+"a"*40),
            dict(id=23, event="push", head_branch="main",
                 display_title="Sprite release "+SHA),
            dict(id=24, event="workflow_dispatch", head_branch="dev",
                 display_title="Sprite release "+SHA),
            dict(id=25, event="workflow_dispatch", head_branch="main",
                 display_title="Sprite release "+SHA),
        ]
        self.assertEqual(module.matching_new_run(runs, known, SHA), 25)

    def test_rejects_ambiguous_duplicate_dispatch(self):
        runs = [dict(id=i, event="workflow_dispatch", head_branch="main",
                     display_title="Sprite release "+SHA) for i in (22, 23)]
        with self.assertRaisesRegex(ValueError, "Ambiguous"):
            module.matching_new_run(runs, set(), SHA)

    def test_dispatch_once_and_find_actual_run(self):
        seen = []
        batches = [
            {"workflow_runs": [dict(id=100)]},
            {"workflow_runs": [dict(id=100)]},
            {"workflow_runs": [dict(id=101, event="workflow_dispatch",
                                   head_branch="main",
                                   display_title="Sprite release "+SHA)]},
        ]
        def api(method, path, token, payload=None):
            seen.append((method, path, payload))
            if method == "GET":
                return batches.pop(0)
            return {}
        run, start = module.dispatch_exact_source(
            SHA, "fake-token", api=api, sleep=lambda _x: None, now=lambda: 12345.0)
        self.assertEqual(run, 101)
        self.assertEqual(start, 12345)
        self.assertEqual(len([t for t in seen if t[0] == "POST"]), 1)
        self.assertEqual([t for t in seen if t[0] == "POST"][0][2]["inputs"]["private_source_sha"], SHA)

    def test_rejects_invalid_sha_before_api(self):
        with self.assertRaisesRegex(ValueError, "SHA"):
            module.dispatch_exact_source("123", "fake")

    def test_rejects_missing_write_token(self):
        with self.assertRaisesRegex(ValueError, "token"):
            module.dispatch_exact_source(SHA, "")

    def test_unknown_run_fails_closed(self):
        def api(method, path, token, payload=None):
            return {"workflow_runs": []}
        with self.assertRaisesRegex(RuntimeError, "not discoverable"):
            module.dispatch_exact_source(
                SHA, "fake", api=api, sleep=lambda _x: None)

    def test_wrong_ancestor_has_no_matching_run(self):
        runs = [dict(id=3,event="workflow_dispatch",head_branch="main",
                     display_title="Sprite release "+"f"*40)]
        self.assertIsNone(module.matching_new_run(runs, set(), SHA))


if __name__ == "__main__":
    unittest.main()
