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
  const sliced = text.slice(0, maxBytes);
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
        const merged = instance.logs.join("");
        const result = truncate(merged, this.maxOutputBytes);
        return {
          id: instance.id,
          pid: instance.pid,
          exitCode,
          stdout: result.text,
          stderr: "",
          truncated: result.truncated,
        };
      } finally {
        await this.manager.destroyInstance(instance);
      }
    });
  }

  async runAll(configs: AgentInstanceConfig[]): Promise<SubagentRunResult[]> {
    return Promise.all(configs.map((config) => this.run(config)));
  }
}
