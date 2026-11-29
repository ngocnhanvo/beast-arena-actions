"""Adverse worker failures must never turn into aggregate green native QA."""
from pathlib import Path
import subprocess
import tempfile
import threading
import unittest
from unittest.mock import patch

import run_native_sprite_rates as qa


def trace(rate):
    return (f"BASE_JUMP_SPARSE_RATE_PASS: fps={rate} "
            "cels=[0, 1, 2, 3] jump=1 land=1 max_altitude_m=1.09806847572327\n"
            f"BASE_JUMP_SINGLE_RATE_NATIVE_PASS: fps={rate} physics_hz=60\n")


class ParallelNativeTests(unittest.TestCase):
    def result(self, output, code=0):
        return subprocess.CompletedProcess([], code, output)

    def test_each_worker_requires_its_own_real_rate_and_60hz(self):
        for rate in qa.RATES:
            self.assertEqual(list(qa.validate_result(self.result(trace(rate)), (rate,), True)), [rate])

    def test_nonzero_with_forged_pass_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "exited"):
            qa.validate_result(self.result(trace(5), 1), (5,), True)

    def test_script_error_even_with_zero_exit_and_pass_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "runtime/compile"):
            qa.validate_result(self.result(trace(5) + "SCRIPT ERROR: invalid call\n"), (5,), True)

    def test_missing_or_wrong_or_duplicate_or_corrupted_rate_is_rejected(self):
        for output in ("", trace(10), trace(5) + trace(5), trace(5).replace("2, 3]", "2, 3, 4, 5]"),
                       trace(5).replace("jump=1", "jump=2"), trace(5).replace("land=1", "land=0")):
            with self.assertRaises(ValueError):
                qa.validate_result(self.result(output), (5,), True)

    def test_missing_physics_marker_or_serial_fallback_is_rejected(self):
        for output in (trace(5).replace("physics_hz=60", "physics_hz=30"),
                       trace(5) + qa.FINAL + ": all four\n"):
            with self.assertRaisesRegex(ValueError, "one exact rate"):
                qa.validate_result(self.result(output), (5,), True)

    def test_no_physical_altitude_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "altitude"):
            qa.validate_result(self.result(trace(5).replace("1.09806847572327", "0.0")), (5,), True)

    def test_launches_four_independent_processes_before_any_can_finish(self):
        barrier = threading.Barrier(4)
        commands = []
        def actual_process(command, **kwargs):
            commands.append(command)
            barrier.wait(timeout=3)
            rate = int(command[-1].split("=")[1])
            return self.result(trace(rate))
        with tempfile.TemporaryDirectory() as temp, patch.object(qa.subprocess, "run", actual_process):
            results = qa.run_parallel("godot", Path(temp), Path(temp))
        self.assertEqual(tuple(sorted(results)), qa.RATES)
        self.assertEqual(len({c[c.index("--log-file") + 1] for c in commands}), 4)
        self.assertTrue(all(c[-2] == "--" for c in commands))

    def test_one_failed_rate_fails_whole_batch_and_joins_all_workers(self):
        completed = []
        def worker(godot, project, log_dir, rate, timeout):
            completed.append(rate)
            if rate == 10:
                raise ValueError("native failure")
            return {rate: 1.098}
        with patch.object(qa, "run_case", worker):
            with self.assertRaisesRegex(ValueError, "fps=10: native failure"):
                qa.run_parallel("godot", Path("."), Path("."))
        self.assertEqual(sorted(completed), list(qa.RATES))

    def test_timeout_cannot_pass(self):
        with patch.object(qa.subprocess, "run", side_effect=subprocess.TimeoutExpired("godot", 45)):
            with self.assertRaisesRegex(ValueError, "timed out"):
                qa.run_case("godot", Path("."), Path("."), 20)

    def test_legacy_default_all_four_is_valid_only_as_serial_baseline(self):
        output = "".join(trace(r).split("BASE_JUMP_SINGLE_RATE")[0] for r in qa.RATES)
        output += qa.FINAL + ": original serial harness\n"
        self.assertEqual(tuple(qa.validate_result(self.result(output), qa.RATES)), qa.RATES)
        with self.assertRaises(ValueError):
            qa.validate_result(self.result(output), (5,), True)


if __name__ == "__main__":
    unittest.main()
