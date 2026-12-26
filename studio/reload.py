"""Development reloader for the studio server."""
from __future__ import annotations

import signal
import subprocess
import sys
import time
from argparse import Namespace
from pathlib import Path

WATCH_DIRS = ("studio", "review", "hanamikoji", "debugger")
POLL_SECONDS = 0.3


def _command(args: Namespace) -> list[str]:
    command = [
        sys.executable, "-m", "studio",
        "--config", args.config,
        "--timeout", str(args.timeout),
        "--host", args.host,
        "--port", str(args.port),
    ]
    if args.log is not None:
        command += ["--log", str(args.log)]
    if args.player is not None:
        command += ["--player", args.player]
    if args.eval_path is not None:
        command += ["--eval", str(args.eval_path)]
    if args.logs_dir is not None:
        command += ["--logs-dir", str(args.logs_dir)]
    return command


def _snapshot(root: Path) -> dict[str, tuple[int, int]]:
    files = {}
    for name in WATCH_DIRS:
        for path in (root / name).rglob("*.py"):
            try:
                stat = path.stat()
            except OSError:
                continue
            files[str(path)] = (stat.st_mtime_ns, stat.st_size)
    return files


def _terminate(process: subprocess.Popen | None) -> None:
    if process is None:
        return
    if process.poll() is None:
        process.terminate()
        try:
            process.wait(timeout=3)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()


def run_reload(args: Namespace) -> int:
    root = Path(__file__).resolve().parent.parent
    process: subprocess.Popen | None = None
    stop_requested = False

    def stop(signum, frame):
        nonlocal stop_requested
        stop_requested = True

    previous_int = signal.getsignal(signal.SIGINT)
    previous_term = signal.getsignal(signal.SIGTERM)
    signal.signal(signal.SIGINT, stop)
    signal.signal(signal.SIGTERM, stop)
    try:
        while not stop_requested:
            snapshot = _snapshot(root)
            process = subprocess.Popen(_command(args))
            while not stop_requested:
                time.sleep(POLL_SECONDS)
                if stop_requested:
                    break
                if _snapshot(root) != snapshot:
                    print("Python change detected, restarting...", flush=True)
                    break
                if process.poll() is not None:
                    print(f"Server exited ({process.returncode}), waiting for changes...", flush=True)
                    while not stop_requested and _snapshot(root) == snapshot:
                        time.sleep(POLL_SECONDS)
                    if not stop_requested:
                        print("Python change detected, restarting...", flush=True)
                    break
            _terminate(process)
            process = None
    finally:
        _terminate(process)
        signal.signal(signal.SIGINT, previous_int)
        signal.signal(signal.SIGTERM, previous_term)
    return 0
