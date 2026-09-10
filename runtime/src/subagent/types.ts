import type { ChildProcess } from "node:child_process";

export interface AgentInstanceConfig {
  id: string;
  cwd: string;
  piHome: string;
  backendId?: string;
  extensionPath?: string;
  command?: string;
  args?: string[];
  env?: Record<string, string>;
}

export interface AgentInstance {
  id: string;
  backendId: string;
  cwd: string;
  piHome: string;
  status: "created" | "running" | "stopped" | "failed";
  process?: ChildProcess;
  pid?: number;
  stdout: string[];
  stderr: string[];
}

export interface IsolationBackend {
  id: string;
  createInstance(config: AgentInstanceConfig): Promise<AgentInstance>;
  destroyInstance(instance: AgentInstance): Promise<void>;
}
