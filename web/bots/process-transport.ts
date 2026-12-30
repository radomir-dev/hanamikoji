import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import type { Interface } from "node:readline";

import type { BotRequest, BotTransport } from "./types.ts";

const MAX_LINE_BYTES = 1024 * 1024;
const STDERR_TAIL = 400;

export class ProcessTransport implements BotTransport {
  private readonly child: ChildProcessWithoutNullStreams;
  private readonly lines: Interface;
  private stderr = "";
  private closed = false;
  private messageListener: ((message: unknown) => void) | null = null;
  private failureListener: ((message: string) => void) | null = null;

  constructor(command: readonly string[], cwd: string) {
    const [executable, ...args] = command;
    if (executable === undefined || executable.length === 0) {
      throw new Error("bot command is empty");
    }
    this.child = spawn(executable, args, { cwd });
    this.lines = createInterface({ input: this.child.stdout, crlfDelay: Infinity });
    this.watch();
  }

  send(message: BotRequest): void {
    if (this.closed) {
      throw new Error("transport is closed");
    }
    this.child.stdin.write(`${JSON.stringify(message)}\n`);
  }

  onMessage(listener: (message: unknown) => void): void {
    this.messageListener = listener;
  }

  onFailure(listener: (message: string) => void): void {
    this.failureListener = listener;
  }

  close(): void {
    if (this.closed) {
      return;
    }
    this.closed = true;
    this.lines.close();
    this.child.stdin.end();
    if (this.child.exitCode !== null) {
      return;
    }
    const timer = setTimeout(() => {
      this.child.kill("SIGKILL");
    }, 500);
    timer.unref();
    this.child.once("exit", () => {
      clearTimeout(timer);
    });
  }

  private watch(): void {
    this.lines.on("line", (line) => {
      this.handleLine(line);
    });
    this.lines.on("close", () => {
      this.fail(`closed stdout${this.stderrTail()}`);
    });
    this.child.stdout.on("error", (error) => {
      this.fail(`stdout error: ${error.message}`);
    });
    this.child.stderr.on("data", (chunk: Buffer) => {
      this.appendStderr(chunk.toString("utf-8"));
    });
    this.child.stdin.on("error", (error) => {
      this.fail(`closed stdin: ${error.message}`);
    });
    this.child.on("error", (error) => {
      this.fail(`cannot start bot: ${error.message}`);
    });
    this.child.on("exit", (code, signal) => {
      this.fail(`exited (${String(code ?? signal ?? "unknown")})${this.stderrTail()}`);
    });
  }

  private handleLine(line: string): void {
    if (this.closed) {
      return;
    }
    if (Buffer.byteLength(line) > MAX_LINE_BYTES) {
      this.fail("oversized line");
      return;
    }
    try {
      this.messageListener?.(JSON.parse(line));
    } catch {
      this.fail(`invalid JSON: ${line.slice(0, 200)}`);
    }
  }

  private fail(message: string): void {
    if (!this.closed) {
      this.failureListener?.(message);
    }
  }

  private appendStderr(text: string): void {
    this.stderr = (this.stderr + text).slice(-STDERR_TAIL);
  }

  private stderrTail(): string {
    const tail = this.stderr.trim();
    return tail ? `; stderr: ${tail}` : "";
  }
}
