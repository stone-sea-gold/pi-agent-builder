import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import type { AgentInstance, AgentInstanceConfig, IsolationBackend } from "../types.js";

const DEFAULT_COMMAND = "pi";
const DEFAULT_ARGS: string[] = [];
const KILL_TIMEOUT_MS = 2000;

async function stopProcess(child: ChildProcess): Promise<void> {
  if (!child.pid) return;
  child.kill("SIGTERM");
  await new Promise<void>((resolvePromise) => {
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      resolvePromise();
    }, KILL_TIMEOUT_MS);
    child.once("exit", () => {
      clearTimeout(timer);
      resolvePromise();
    });
  });
}

export function createLocalProcessBackend(): IsolationBackend {
  return {
    id: "local-process",

    async createInstance(config: AgentInstanceConfig): Promise<AgentInstance> {
      const cwd = resolve(config.cwd);
      const piHome = resolve(config.piHome);
      mkdirSync(cwd, { recursive: true });
      mkdirSync(piHome, { recursive: true });

      const command = config.command ?? DEFAULT_COMMAND;
      const args = config.args ?? DEFAULT_ARGS;
      const extensionArgs = config.extensionPath ? ["-e", config.extensionPath] : [];

      const child = spawn(command, [...extensionArgs, ...args], {
        cwd,
        stdio: ["ignore", "pipe", "pipe"],
        env: {
          ...process.env,
          ...config.env,
          PI_CODING_AGENT_DIR: piHome,
        },
      });

      const logs: string[] = [];
      child.stdout?.on("data", (chunk) => logs.push(String(chunk)));
      child.stderr?.on("data", (chunk) => logs.push(String(chunk)));

      const instance: AgentInstance = {
        id: config.id,
        backendId: "local-process",
        cwd,
        piHome,
        status: "running",
        process: child,
        pid: child.pid,
        logs,
      };

      return instance;
    },

    async destroyInstance(instance: AgentInstance): Promise<void> {
      if (instance.process) {
        await stopProcess(instance.process);
      }
      instance.status = "stopped";
    },
  };
}
