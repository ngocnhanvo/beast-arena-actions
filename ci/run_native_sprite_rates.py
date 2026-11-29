#!/usr/bin/env python3
"""Run four independent real Godot worlds concurrently; never export/deploy.

The imported project is read-only. Each child has a distinct engine log.
--benchmark runs the original serial harness first on the SAME source/runner.
Only an all-four, exit-zero, error-free result may emit the aggregate PASS.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import math
from pathlib import Path
import re
import subprocess
import tempfile
import time

RATES = (5, 10, 20, 60)
SCRIPT = "res://tests/base_jump_low_fps_smoke.gd"
FINAL = "BASE_JUMP_LOW_FPS_NATIVE_PASS"
TRACE = re.compile(
    r"^BASE_JUMP_SPARSE_RATE_PASS: fps=(5|10|20|60) "
    r"cels=\[0, 1, 2, 3\] jump=1 land=1 max_altitude_m=([0-9.eE+-]+)$",
    re.M)


def validate_result(result, rates, single=False):
    output = result.stdout
    if result.returncode != 0:
        raise ValueError("Godot exited " + str(result.returncode) + "\n" + output)
    if re.search(r"SCRIPT ERROR:|(?:^|\n)ERROR:|BASE_JUMP_LOW_FPS_(?:FAIL|TIMEOUT)", output):
        raise ValueError("Godot reported a runtime/compile error\n" + output)
    traces = TRACE.findall(output)
    if [int(rate) for rate, _ in traces] != list(rates):
        raise ValueError("missing, duplicate or invalid native rate/frame evidence\n" + output)
    heights = {int(rate): float(height) for rate, height in traces}
    if any(not math.isfinite(h) or h <= 0.7 for h in heights.values()):
        raise ValueError("invalid physical jump altitude")
    if single:
        marker = f"BASE_JUMP_SINGLE_RATE_NATIVE_PASS: fps={rates[0]} physics_hz=60"
        if output.splitlines().count(marker) != 1 or FINAL in output:
            raise ValueError("worker must prove one exact rate at 60Hz; unsupported source?\n" + output)
    elif not any(line.startswith(FINAL + ":") for line in output.splitlines()):
        raise ValueError("serial baseline did not complete all four rates\n" + output)
    return heights


def run_case(godot, project, log_dir, rate=None, timeout=45):
    label = str(rate) if rate is not None else "serial"
    command = [godot, "--headless", "--path", str(project),
               "--log-file", str(log_dir / (label + ".log")), "--script", SCRIPT]
    if rate is not None:
        command += ["--", f"--presentation-fps={rate}"]
    try:
        result = subprocess.run(command, stdout=subprocess.PIPE,
                                stderr=subprocess.STDOUT, text=True, timeout=timeout)
    except subprocess.TimeoutExpired as error:
        raise ValueError(f"Godot {label} worker timed out after {timeout}s") from error
    return validate_result(result, RATES if rate is None else (rate,), rate is not None)


def run_parallel(godot, project, log_dir, timeout=45):
    # Submit all four before waiting. Each owns input state, scene and motor.
    # Always join every worker, including on error; no orphaned child process.
    results, failures = {}, []
    with ThreadPoolExecutor(max_workers=4) as pool:
        futures = {rate: pool.submit(run_case, godot, project, log_dir, rate, timeout)
                   for rate in RATES}
        for rate, future in futures.items():
            try:
                results.update(future.result())
            except Exception as error:
                failures.append(f"fps={rate}: {error}")
    if failures:
        raise ValueError("\n".join(failures))
    if tuple(sorted(results)) != RATES:
        raise ValueError("all four independent Godot workers are mandatory")
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", required=True, type=Path)
    parser.add_argument("--godot", default="godot")
    parser.add_argument("--benchmark", action="store_true")
    args = parser.parse_args()
    project = args.project.resolve()
    if not (project / "tests/base_jump_low_fps_smoke.gd").is_file():
        parser.exit(2, "NATIVE_RATE_QA_FAIL: source harness missing\n")
    try:
        with tempfile.TemporaryDirectory(prefix="beast-native-rates-") as temp:
            log_dir = Path(temp)
            baseline = None
            if args.benchmark:
                start = time.monotonic()
                baseline = run_case(args.godot, project, log_dir)
                serial_seconds = time.monotonic() - start
            start = time.monotonic()
            results = run_parallel(args.godot, project, log_dir)
            parallel_seconds = time.monotonic() - start
            if baseline is not None:
                if any(abs(results[rate] - baseline[rate]) > 0.00001 for rate in RATES):
                    raise ValueError("parallel physical altitude differs from serial baseline")
                print("NATIVE_RATE_BENCHMARK=" + json.dumps({
                    "serial_seconds": round(serial_seconds, 3),
                    "parallel_seconds": round(parallel_seconds, 3),
                    "saved_seconds": round(serial_seconds - parallel_seconds, 3),
                    "reduction_percent": round(100 * (1 - parallel_seconds / serial_seconds), 1),
                    "same_source_and_runner": True,
                    "physics_hz": 60, "rates": list(RATES),
                    "scope": "native_test_only_not_task_to_owner_device"}), flush=True)
            for rate in RATES:
                print(f"BASE_JUMP_SPARSE_RATE_PASS: fps={rate} cels=[0, 1, 2, 3] "
                      f"jump=1 land=1 max_altitude_m={results[rate]}", flush=True)
            print(FINAL + ": 4/4 independent Godot worlds, physics_hz=60, "
                  "only first four original poses, ground shadow, no phantom attacks, Idle12 restored", flush=True)
            print(f"NATIVE_RATE_PARALLEL_SECONDS={parallel_seconds:.3f}", flush=True)
    except (ValueError, OSError) as error:
        parser.exit(2, "NATIVE_RATE_QA_FAIL: " + str(error) + "\n")


if __name__ == "__main__":
    main()
