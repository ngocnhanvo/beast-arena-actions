"""Adversarial one-command approved sprite request tests. No live network."""
import importlib.util
import json
import subprocess
import tempfile
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location(
    "prepare_approved_sprite_release",
    Path(__file__).with_name("prepare_approved_sprite_release.py"))
tool = importlib.util.module_from_spec(spec)
spec.loader.exec_module(tool)

OLD = "51caca5f01da58f48434114596cc989f2c0c0ed0"
NEW = "41fd9dfaa66ceb4090530f9042d066bace4f152f"
REASON = "Owner explicitly approved the source for in-game review, not final art signoff."
DAY = "20261129"


def command(folder, *args):
    return subprocess.run(["git", "-C", str(folder), *args], check=True,
                          capture_output=True, text=True).stdout.strip()


class PreparedReleaseTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name) / "public"
        self.root.mkdir()
        (self.root / "release_requests").mkdir()

    def deliver(self, **kwargs):
        return tool.deliver(self.root, NEW, "walk-preview", REASON, day=DAY, **kwargs)

    def test_dry_run_never_writes(self):
        result = self.deliver()
        self.assertEqual(result["status"], "DRY_RUN_NOT_DEPLOYED")
        self.assertEqual(list((self.root / "release_requests").glob("*.json")), [])

    def test_requires_explicit_owner_before_writing(self):
        with self.assertRaisesRegex(ValueError, "owner-confirmed"):
            self.deliver(write=True)

    def test_written_schema_matches_actual_one_file_gate(self):
        report = self.deliver(write=True, owner_confirmed=True)
        self.assertEqual(report["status"], "PREPARED_NOT_DEPLOYED")
        self.assertEqual(report["sha"], NEW)
        data = json.loads((self.root / report["path"]).read_text())
        self.assertEqual(data["approval_scope"], "OWNER_REQUESTED_INGAME_REVIEW")

    def test_duplicate_source_refused_even_if_slug_changes(self):
        self.deliver(write=True, owner_confirmed=True)
        with self.assertRaisesRegex(ValueError, "already has a release"):
            tool.deliver(self.root, NEW, "another-draft", REASON, day=DAY,
                         write=True, owner_confirmed=True)

    def test_invalid_names_and_approval_text(self):
        for slug in ("../bad", "WALK", "a", "with_space"):
            with self.subTest(slug=slug), self.assertRaisesRegex(ValueError, "slug"):
                tool.make_request(NEW, slug, REASON, DAY)
        with self.assertRaisesRegex(ValueError, "40 lowercase"):
            tool.make_request(NEW[:8], "walk-preview", REASON, DAY)
        with self.assertRaisesRegex(ValueError, "single-line"):
            tool.make_request(NEW, "walk-preview", REASON + "\n", DAY)

    def test_push_requires_clean_main_and_ancestry(self):
        command(self.root, "init", "-q")
        command(self.root, "config", "user.name", "Release Test")
        command(self.root, "config", "user.email", "release@example.invalid")
        command(self.root, "checkout", "-qb", "main")
        (self.root / "README.md").write_text("Original docs")
        command(self.root, "add", ".")
        command(self.root, "commit", "-qm", "initial")
        (self.root / "DIRTY").write_text("uncommitted")
        with self.assertRaisesRegex(ValueError, "clean"):
            self.deliver(push=True, owner_confirmed=True, private_token="fake")

    def test_one_file_safe_push_to_bare_remote(self):
        remote = Path(self.temp.name) / "remote.git"
        command(self.root, "init", "-q")
        command(self.root, "checkout", "-qb", "main")
        command(self.root, "config", "user.name", "Release Test")
        command(self.root, "config", "user.email", "release@example.invalid")
        (self.root / "README.md").write_text("unchanged")
        command(self.root, "add", ".")
        command(self.root, "commit", "-qm", "initial")
        subprocess.run(["git", "init", "--bare", "-q", str(remote)],
                       check=True, capture_output=True)
        command(self.root, "remote", "add", "origin", str(remote))
        command(self.root, "push", "-u", "origin", "main")
        calls = []
        result = self.deliver(
            push=True, owner_confirmed=True, private_token="fake",
            verify_private=lambda sha, token: calls.append((sha, token)))
        self.assertEqual(result["status"], "PUSHED_PENDING_GITHUB_ACTIONS")
        self.assertEqual(calls, [(NEW, "fake")])
        self.assertEqual(command(self.root, "diff-tree", "--no-commit-id",
                         "--name-status", "-r", "HEAD"),
                         "A\t" + result["path"])
        self.assertEqual(command(self.root, "rev-parse", "HEAD"),
                         command(self.root, "rev-parse", "refs/remotes/origin/main"))
        self.assertEqual(command(self.root, "status", "--porcelain"), "")
        with self.assertRaisesRegex(ValueError, "already has a release"):
            self.deliver(write=True, owner_confirmed=True)

    def _setup_test_remote(self):
        """Self-contained local test: cannot contact real GitHub."""
        remote = Path(self.temp.name) / "remote.git"
        command(self.root, "init", "-q")
        command(self.root, "checkout", "-qb", "main")
        command(self.root, "config", "user.name", "Release Test")
        command(self.root, "config", "user.email", "release@example.invalid")
        (self.root / "README.md").write_text("unchanged")
        command(self.root, "add", ".")
        command(self.root, "commit", "-qm", "initial")
        subprocess.run(["git", "init", "--bare", "-q", str(remote)],
                       check=True, capture_output=True)
        command(self.root, "remote", "add", "origin", str(remote))
        command(self.root, "push", "-u", "origin", "main")
        return remote

    def test_write_then_push_exact_prepared_request(self):
        self._setup_test_remote()
        prepared = self.deliver(write=True, owner_confirmed=True)
        self.assertEqual(prepared["status"], "PREPARED_NOT_DEPLOYED")
        self.assertEqual(command(self.root, "status", "--porcelain",
                                 "--untracked-files=all"),
                         "?? " + prepared["path"])
        calls = []
        result = self.deliver(
            push=True, owner_confirmed=True, private_token="fake",
            verify_private=lambda sha, token: calls.append((sha, token)))
        self.assertEqual(result["status"], "PUSHED_PENDING_GITHUB_ACTIONS")
        self.assertEqual(calls, [(NEW, "fake")])
        self.assertEqual(command(self.root, "diff-tree", "--no-commit-id",
                         "--name-status", "-r", "HEAD"),
                         "A\t" + prepared["path"])
        self.assertEqual(command(self.root, "rev-parse", "HEAD"),
                         command(self.root, "rev-parse", "refs/remotes/origin/main"))
        self.assertEqual(command(self.root, "status", "--porcelain"), "")

    def test_modified_prepared_request_fails_closed(self):
        self._setup_test_remote()
        prepared = self.deliver(write=True, owner_confirmed=True)
        file = self.root / prepared["path"]
        file.write_text(file.read_text().replace("approved", "unapproved"))
        with self.assertRaisesRegex(ValueError, "differs from exact"):
            self.deliver(push=True, owner_confirmed=True, private_token="fake",
                         verify_private=lambda *_: self.fail("should not query Private"))
        self.assertNotEqual(command(self.root, "status", "--porcelain"), "")
        self.assertEqual(command(self.root, "log", "-1", "--format=%s"), "initial")

    def test_prepared_with_unrelated_dirty_path_is_blocked(self):
        self._setup_test_remote()
        prepared = self.deliver(write=True, owner_confirmed=True)
        (self.root / "UNRELATED").write_text("unrelated agent working")
        with self.assertRaisesRegex(ValueError, "clean except"):
            self.deliver(push=True, owner_confirmed=True, private_token="fake",
                         verify_private=lambda *_: self.fail("should not query Private"))
        self.assertTrue((self.root / prepared["path"]).exists())
        self.assertEqual(command(self.root, "log", "-1", "--format=%s"), "initial")

    def test_unsynced_remote_is_fail_closed(self):
        remote = Path(self.temp.name) / "remote.git"
        command(self.root, "init", "-q")
        command(self.root, "checkout", "-qb", "main")
        command(self.root, "config", "user.name", "Release Test")
        command(self.root, "config", "user.email", "release@example.invalid")
        (self.root / "README.md").write_text("init")
        command(self.root, "add", ".")
        command(self.root, "commit", "-qm", "initial")
        subprocess.run(["git", "init", "--bare", "-q", str(remote)],
                       check=True, capture_output=True)
        command(self.root, "remote", "add", "origin", str(remote))
        command(self.root, "push", "-u", "origin", "main")
        # Pushing a newer commit from another checkout invalidates main.
        other = Path(self.temp.name) / "other"
        subprocess.run(["git", "clone", "-q", "-b", "main", str(remote), str(other)],
                       check=True, capture_output=True)
        command(other, "config", "user.name", "Another Agent")
        command(other, "config", "user.email", "agent@example.invalid")
        (other / "README.md").write_text("newer")
        command(other, "add", ".")
        command(other, "commit", "-qm", "other agent changed main")
        command(other, "push", "origin", "HEAD:refs/heads/main")
        with self.assertRaisesRegex(ValueError, "differs from origin/main"):
            self.deliver(push=True, owner_confirmed=True, private_token="fake",
                         verify_private=lambda *_: None)
        self.assertEqual(list((self.root / "release_requests").glob("*.json")), [])


if __name__ == "__main__":
    unittest.main()
