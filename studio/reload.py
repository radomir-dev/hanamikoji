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

    def stop(signum, frame):
        raise KeyboardInterrupt

    previous = signal.getsignal(signal.SIGTERM)
    signal.signal(signal.SIGTERM, stop)
    try:
        while True:
            snapshot = _snapshot(root)
            process = subprocess.Popen(_command(args))
            while True:
                time.sleep(POLL_SECONDS)
                if _snapshot(root) != snapshot:
                    print("Python change detected, restarting...", flush=True)
                    break
                if process.poll() is not None:
                    print(f"Server exited ({process.returncode}), waiting for changes...", flush=True)
                    while _snapshot(root) == snapshot:
                        time.sleep(POLL_SECONDS)
                    print("Python change detected, restarting...", flush=True)
                    break
            _terminate(process)
            process = None
    except KeyboardInterrupt:
        pass
    finally:
        _terminate(process)
        signal.signal(signal.SIGTERM, previous)
    return 0
