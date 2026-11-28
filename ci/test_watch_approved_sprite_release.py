"""Offline adversarial watch tests: simulated GitHub Actions, no real deploy."""
import importlib.util
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location(
    "watch_approved_sprite_release",
    Path(__file__).with_name("watch_approved_sprite_release.py"))
watch = importlib.util.module_from_spec(spec)
spec.loader.exec_module(watch)

PUBLIC = "efc523a0b6f90abf7feb3fa6e9c7c50af66f3fe3"
PRIVATE = "41fd9dfaa66ceb4090530f9042d066bace4f152f"


class FakeGitHub:
    def __init__(self):
        self.phase = 0
        self.t = 0.0
        self.fail = ""
        self.duplicate = ""
        self.requests = []
        self.parent = {
            "id": 46181143002, "head_sha": PUBLIC, "head_branch": "main",
            "path": watch.PARENT_PATH, "event": "push",
            "created_at": "2026-11-28T19:26:00Z",
            "status": "in_progress", "conclusion": None,
        }
        self.child = {
            "id": 46181161231, "head_branch": "main", "head_sha": PUBLIC,
            "path": watch.CHILD_PATH, "event": "workflow_dispatch",
            "display_title": "Sprite release " + PRIVATE,
            "created_at": "2026-11-28T19:26:13Z",
            "status": "in_progress", "conclusion": None,
        }

    def now(self):
        return self.t

    def sleep(self, seconds):
        self.t += seconds
        self.phase += 1

    def api(self, path, token):
        self.requests.append((path, token))
        if path == "/actions/runs?event=push&per_page=100":
            data = [] if self.phase == 0 else [dict(self.parent)]
            if self.duplicate == "parent":
                data *= 2
            return {"workflow_runs": data}
        if path == "/actions/runs/" + str(self.parent["id"]):
            result = dict(self.parent)
            if self.phase >= 3:
                result.update(status="completed", conclusion="failure"
                              if self.fail == "parent" else "success")
            return result
        if path == "/actions/runs?event=workflow_dispatch&per_page=100":
            data = [] if self.phase < 2 else [dict(self.child)]
            if self.duplicate == "child":
                data *= 2
            return {"workflow_runs": data}
        if path == "/actions/runs/" + str(self.child["id"]):
            result = dict(self.child)
            if self.phase >= 3 or self.fail == "child":
                result.update(status="completed", conclusion="failure"
                              if self.fail == "child" else "success")
            return result
        if path == "/actions/runs/" + str(self.parent["id"]) + "/jobs?per_page=100":
            step_conclusion = "skipped" if self.fail == "parent_browser_skip" else "success"
            return {"jobs": [{
                "name": watch.PARENT_JOB, "status": "completed", "conclusion": "success",
                "steps": [{
                    "name": watch.PARENT_BROWSER_STEP, "status": "completed",
                    "conclusion": step_conclusion
                }]
            }]}
        if path == "/actions/runs/" + str(self.child["id"]) + "/jobs?per_page=100":
            names = list(watch.REQUIRED_JOBS)
            if self.fail == "job":
                names.pop()
            jobs = [{"name": n, "status": "completed", "conclusion": "success"}
                    for n in names]
            for job in jobs:
                if job["name"] == watch.PAGES_JOB:
                    job["steps"] = [
                        {"name": "Deploy Pages (attempt 1)", "status": "completed",
                         "conclusion": "skipped" if self.fail == "deploy_skip" else "success"},
                        {"name": watch.PAGES_REQUIRED_STEPS[0], "status": "completed",
                         "conclusion": "skipped" if self.fail == "pages_confirm_skip" else "success"},
                        {"name": watch.PAGES_REQUIRED_STEPS[1], "status": "completed",
                         "conclusion": "skipped" if self.fail == "browser_skip" else "success"},
                    ]
            return {"jobs": jobs}
        raise AssertionError("Unexpected GitHub read API: " + path)


class WatchTests(unittest.TestCase):
    def check(self, fixture, **args):
        return watch.watch_release(
            PUBLIC, PRIVATE, token="safe-test",
            api=fixture.api, now=fixture.now, sleep=fixture.sleep,
            poll_seconds=1, timeout_seconds=7, **args)

    def test_real_shape_parent_child_three_jobs_and_real_browser_gate(self):
        f = FakeGitHub()
        result = self.check(f)
        self.assertEqual(result["status"],
            "CI_PAGES_CANONICAL_CHROMIUM_PASS_OWNER_PC_NOT_VERIFIED")
        self.assertEqual(result["parent_run_id"], 46181143002)
        self.assertEqual(result["child_run_id"], 46181161231)
        self.assertEqual(len(result["required_jobs"]), 3)
        self.assertEqual(len(result["verified_steps"]), 4)
        self.assertIn(watch.PARENT_BROWSER_STEP, result["verified_steps"])
        self.assertIn(watch.PAGES_REQUIRED_STEPS[1], result["verified_steps"])
        self.assertTrue(all(p.startswith("/actions/") for p, _ in f.requests))
        self.assertTrue(all(t == "safe-test" for _, t in f.requests))

    def test_failed_parent_stops(self):
        f = FakeGitHub()
        f.fail = "parent"
        with self.assertRaisesRegex(RuntimeError, "parent .* failed"):
            self.check(f)

    def test_failed_child_stops(self):
        f = FakeGitHub()
        f.fail = "child"
        with self.assertRaisesRegex(RuntimeError, "child .* failed"):
            self.check(f)

    def test_missing_pages_or_chromium_job_fails(self):
        f = FakeGitHub()
        f.fail = "job"
        with self.assertRaisesRegex(RuntimeError, "missing required job"):
            self.check(f)

    def test_green_jobs_with_skipped_browser_or_deploy_must_fail(self):
        for reason in ("parent_browser_skip", "browser_skip",
                       "pages_confirm_skip", "deploy_skip"):
            with self.subTest(reason=reason):
                f = FakeGitHub()
                f.fail = reason
                with self.assertRaisesRegex(RuntimeError, "step PASS|successful deploy attempt"):
                    self.check(f)

    def test_ambiguous_parent_is_rejected(self):
        f = FakeGitHub()
        f.duplicate = "parent"
        with self.assertRaisesRegex(ValueError, "Ambiguous"):
            self.check(f)

    def test_ambiguous_child_is_rejected(self):
        f = FakeGitHub()
        f.duplicate = "child"
        with self.assertRaisesRegex(ValueError, "Ambiguous"):
            self.check(f)

    def test_wrong_public_sha_never_claims_success(self):
        f = FakeGitHub()
        with self.assertRaises(TimeoutError):
            watch.watch_release(
                "9" * 40, PRIVATE, token="safe-test", api=f.api,
                now=f.now, sleep=f.sleep, poll_seconds=1, timeout_seconds=3)

    def test_child_must_match_exact_one_file_public_commit(self):
        f = FakeGitHub()
        f.child["head_sha"] = "a" * 40
        with self.assertRaises(TimeoutError):
            self.check(f)

    def test_wrong_private_sha_never_claims_success(self):
        f = FakeGitHub()
        with self.assertRaises(TimeoutError):
            watch.watch_release(
                PUBLIC, "a" * 40, token="safe-test", api=f.api,
                now=f.now, sleep=f.sleep, poll_seconds=1, timeout_seconds=4)

    def test_invalid_sha_and_timeout_fail_closed(self):
        f = FakeGitHub()
        with self.assertRaisesRegex(ValueError, "40 lowercase"):
            watch.watch_release("short", PRIVATE, api=f.api)
        with self.assertRaisesRegex(ValueError, "Invalid"):
            watch.watch_release(PUBLIC, PRIVATE, api=f.api, poll_seconds=0)

    def test_resume_old_parent_and_child_without_relisting_history(self):
        f = FakeGitHub()
        f.phase = 3
        result = self.check(f, parent_run_id=46181143002,
                            child_run_id=46181161231)
        self.assertEqual(result["status"],
            "CI_PAGES_CANONICAL_CHROMIUM_PASS_OWNER_PC_NOT_VERIFIED")
        self.assertFalse(any("?event=" in path for path, _ in f.requests))

    def test_resume_rejects_wrong_child_sha_or_untrusted_id(self):
        f = FakeGitHub()
        f.phase = 3
        f.child["head_sha"] = "a" * 40
        with self.assertRaisesRegex(ValueError, "Child GitHub Actions identity"):
            self.check(f, parent_run_id=46181143002,
                       child_run_id=46181161231)
        with self.assertRaisesRegex(ValueError, "positive integer"):
            self.check(FakeGitHub(), parent_run_id=0)
        with self.assertRaisesRegex(ValueError, "requires parent_run_id"):
            self.check(FakeGitHub(), child_run_id=46181161231)

    def test_out_of_window_child_does_not_match(self):
        f = FakeGitHub()
        f.child["created_at"] = "2026-11-28T20:26:13Z"
        with self.assertRaises(TimeoutError):
            self.check(f)


if __name__ == "__main__":
    unittest.main()
