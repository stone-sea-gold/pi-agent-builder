// Multi-agent isolation sandbox: runs multiple agent instances concurrently
// in separate processes/directories/Pi homes without interference.

import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { IsolationManager } from "../isolation/manager.js";
import { createLocalProcessBackend } from "../isolation/backends/local-process.js";
import type { AgentInstance, AgentInstanceConfig } from "../isolation/types.js";
import { InstancePool } from "../concurrency/pool.js";

export interface IsolationSandboxOptions {
  maxParallel?: number;
  timeoutMs?: number;
  baseDir?: string;
}

export class IsolationSandbox {
  private readonly manager: IsolationManager;
  private readonly pool: InstancePool;
  private readonly baseDir: string;

  constructor(options: IsolationSandboxOptions = {}) {
    this.manager = new IsolationManager();
    this.manager.registerBackend(createLocalProcessBackend());
    this.pool = new InstancePool({
      maxParallel: options.maxParallel ?? 4,
      timeoutMs: options.timeoutMs ?? 10 * 60 * 1000,
    });
    this.baseDir = options.baseDir ?? mkdtempSync(join(tmpdir(), "pi-agent-sandbox-"));
  }

  get activeCount(): number {
    return this.pool.activeCount;
  }

  get queuedCount(): number {
    return this.pool.queuedCount;
  }

  async create(config: AgentInstanceConfig): Promise<AgentInstance> {
    const cwd = config.cwd ?? join(this.baseDir, config.id, "workspace");
    const piHome = config.piHome ?? join(this.baseDir, config.id, ".pi");
    return this.manager.createInstance("local-process", {
      ...config,
      cwd,
      piHome,
    });
  }

  async destroy(instance: AgentInstance): Promise<void> {
    await this.manager.destroyInstance(instance);
  }

  async run(
    config: AgentInstanceConfig,
    task: (instance: AgentInstance, signal: AbortSignal) => Promise<void>,
  ): Promise<AgentInstance> {
    return this.pool.run(async (signal) => {
      const instance = await this.create(config);
      try {
        await task(instance, signal);
        return instance;
      } finally {
        await this.destroy(instance);
      }
    });
  }

  async runAll(
    configs: AgentInstanceConfig[],
    task: (instance: AgentInstance, signal: AbortSignal) => Promise<void>,
  ): Promise<AgentInstance[]> {
    return this.pool.runAll(
      configs.map((config) => (signal) =>
        (async () => {
          const instance = await this.create(config);
          try {
            await task(instance, signal);
            return instance;
          } finally {
            await this.destroy(instance);
          }
        })(),
      ),
    );
  }
}

export function createIsolationSandbox(
  options: IsolationSandboxOptions = {},
): IsolationSandbox {
  return new IsolationSandbox(options);
}
