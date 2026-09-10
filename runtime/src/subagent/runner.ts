import { IsolationManager } from "./manager.js";
import { InstancePool } from "./pool.js";
import { createLocalProcessBackend } from "./local-process.js";
import type { AgentInstance, AgentInstanceConfig } from "./types.js";

export interface SubagentRunResult {
  id: string;
  pid?: number;
  exitCode: number;
  stdout: string;
  stderr: string;
  truncated: boolean;
}

export interface SubagentRunnerOptions {
  maxParallel?: number;
  timeoutMs?: number;
  maxOutputBytes?: number;
}

function waitForExit(instance: AgentInstance, signal: AbortSignal): Promise<number> {
  const child = instance.process;
  if (!child?.pid) return Promise.resolve(1);
  return new Promise<number>((resolve) => {
    const finish = (code: number) => {
      child.removeListener("exit", onExit);
      signal.removeEventListener("abort", onAbort);
      resolve(code);
    };
    const onExit = (code: number | null) => finish(code ?? 0);
    const onAbort = () => finish(124);
    child.once("exit", onExit);
    if (signal.aborted) onAbort();
    else signal.addEventListener("abort", onAbort, { once: true });
  });
}

function truncate(text: string, maxBytes: number): { text: string; truncated: boolean } {
  const bytes = Buffer.byteLength(text, "utf-8");
  if (bytes <= maxBytes) return { text, truncated: false };
  let sliced = Buffer.from(text, "utf-8")
    .subarray(0, maxBytes)
    .toString("utf-8");
  while (Buffer.byteLength(sliced, "utf-8") > maxBytes) {
    sliced = sliced.slice(0, -1);
  }
  return {
    text: `${sliced}\n\n[Output truncated at ${maxBytes} bytes]`,
    truncated: true,
  };
}

export class SubagentRunner {
  private readonly manager = new IsolationManager();
  private readonly pool: InstancePool;
  private readonly maxOutputBytes: number;

  constructor(options: SubagentRunnerOptions = {}) {
    this.manager.registerBackend(createLocalProcessBackend());
    this.pool = new InstancePool({
      maxParallel: options.maxParallel ?? 4,
      timeoutMs: options.timeoutMs ?? 10 * 60 * 1000,
    });
    this.maxOutputBytes = options.maxOutputBytes ?? 50 * 1024;
  }

  get activeCount(): number {
    return this.pool.activeCount;
  }

  get queuedCount(): number {
    return this.pool.queuedCount;
  }

  async run(config: AgentInstanceConfig): Promise<SubagentRunResult> {
    return this.pool.run(async (signal) => {
      const instance = await this.manager.createInstance("local-process", config);
      try {
        const exitCode = await waitForExit(instance, signal);
        const stdoutText = instance.stdout.join("");
        const stderrText = instance.stderr.join("");
        const result = truncate(stdoutText, this.maxOutputBytes);
        return {
          id: instance.id,
          pid: instance.pid,
          exitCode,
          stdout: result.text,
          stderr: stderrText,
          truncated: result.truncated,
        };
      } finally {
        await this.manager.destroyInstance(instance);
      }
    });
  }

  async runAll(configs: AgentInstanceConfig[]): Promise<SubagentRunResult[]> {
    const settled = await Promise.allSettled(
      configs.map((config) => this.run(config)),
    );
    return settled.map((entry, index) =>
      entry.status === "fulfilled"
        ? entry.value
        : {
            id: configs[index].id,
            pid: undefined,
            exitCode: 1,
            stdout: "",
            stderr: String(entry.reason),
            truncated: false,
          },
    );
  }
}
