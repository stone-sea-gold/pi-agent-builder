import { execFileSync, spawn, type ChildProcessWithoutNullStreams } from "node:child_process";

export interface RpcMessage {
  type?: string;
  id?: string;
  command?: string;
  success?: boolean;
  data?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface RpcCommandInfo {
  name: string;
  description?: string;
  source?: string;
  path?: string;
}

export function piCommand(): string {
  return process.platform === "win32" ? "pi.cmd" : "pi";
}

export function installLocalPackage(cwd: string, piHome: string): void {
  execFileSync(piCommand(), ["install", ".", "-l"], {
    cwd,
    env: { ...process.env, PI_CODING_AGENT_DIR: piHome },
    stdio: "pipe",
  });
}

export class PiRpcClient {
  private readonly child: ChildProcessWithoutNullStreams;
  private buffer = "";
  private readonly messages: RpcMessage[] = [];
  private readonly waiters: Array<{
    predicate: (message: RpcMessage) => boolean;
    resolve: (message: RpcMessage) => void;
    timer: NodeJS.Timeout;
  }> = [];
  private nextId = 1;

  constructor(cwd: string, env: NodeJS.ProcessEnv = {}) {
    this.child = spawn(
      piCommand(),
      ["--mode", "rpc", "--no-session", "--approve"],
      {
        cwd,
        env: { ...process.env, ...env },
        stdio: ["pipe", "pipe", "pipe"],
      },
    ) as ChildProcessWithoutNullStreams;

    this.child.stdout.on("data", (chunk: Buffer) => {
      this.onData(String(chunk));
    });

    this.child.stderr.on("data", () => {
      // 测试失败时 stderr 由调用方通过 close/错误信息体现
    });
  }

  private onData(chunk: string): void {
    this.buffer += chunk;
    const lines = this.buffer.split("\n");
    this.buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      let message: RpcMessage;
      try {
        message = JSON.parse(trimmed) as RpcMessage;
      } catch {
        continue;
      }
      this.messages.push(message);
      for (let i = this.waiters.length - 1; i >= 0; i--) {
        const waiter = this.waiters[i];
        if (!waiter.predicate(message)) continue;
        clearTimeout(waiter.timer);
        this.waiters.splice(i, 1);
        waiter.resolve(message);
      }
    }
  }

  send(command: Record<string, unknown>): string {
    const id = String(this.nextId++);
    this.child.stdin.write(`${JSON.stringify({ ...command, id })}\n`);
    return id;
  }

  waitFor(
    predicate: (message: RpcMessage) => boolean,
    timeoutMs = 15000,
  ): Promise<RpcMessage> {
    const existing = this.messages.find(predicate);
    if (existing) return Promise.resolve(existing);

    return new Promise<RpcMessage>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error("Timeout waiting for RPC message"));
      }, timeoutMs);
      this.waiters.push({ predicate, resolve, timer });
    });
  }

  async getCommands(timeoutMs = 15000): Promise<RpcCommandInfo[]> {
    const id = this.send({ type: "get_commands" });
    const response = await this.waitFor(
      (message) =>
        message.type === "response" &&
        message.id === id &&
        message.command === "get_commands",
      timeoutMs,
    );
    if (!response.success) {
      throw new Error(`get_commands failed: ${JSON.stringify(response)}`);
    }
    const data = response.data as { commands?: RpcCommandInfo[] } | undefined;
    return data?.commands ?? [];
  }

  close(): void {
    this.child.kill("SIGTERM");
  }
}
