import {
  execFileSync,
  spawn,
  type ChildProcessWithoutNullStreams,
} from "node:child_process";
import { StringDecoder } from "node:string_decoder";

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
  try {
    execFileSync(piCommand(), ["install", ".", "-l"], {
      cwd,
      env: { ...process.env, PI_CODING_AGENT_DIR: piHome },
      stdio: "pipe",
    });
  } catch (error: any) {
    const stdout = String(error?.stdout ?? "");
    const stderr = String(error?.stderr ?? "");
    throw new Error(
      `pi install failed: ${stdout || stderr || String(error)}`.trim(),
    );
  }
}

type Waiter = {
  predicate: (message: RpcMessage) => boolean;
  resolve: (message: RpcMessage) => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
};

export class PiRpcClient {
  private readonly child: ChildProcessWithoutNullStreams;
  private readonly decoder = new StringDecoder("utf8");
  private buffer = "";
  private stderr = "";
  private readonly messages: RpcMessage[] = [];
  private readonly waiters: Waiter[] = [];
  private nextId = 1;
  private exited = false;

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
      this.onData(this.decoder.write(chunk));
    });

    this.child.stderr.on("data", (chunk: Buffer) => {
      this.stderr += String(chunk);
    });

    this.child.on("error", (error) => {
      this.exited = true;
      this.failAll(new Error(`pi process error: ${error.message}`));
    });

    this.child.on("exit", (code, signal) => {
      this.exited = true;
      this.decoder.end();
      this.failAll(
        new Error(
          `pi process exited with code ${code ?? "null"} signal ${signal ?? "null"}` +
            (this.stderr ? `\n${this.stderr}` : ""),
        ),
      );
    });

    this.child.stdin.on("error", (error) => {
      this.exited = true;
      this.failAll(new Error(`pi stdin error: ${error.message}`));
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
      this.settleWaiters(message);
    }
  }

  private settleWaiters(message: RpcMessage): void {
    for (let i = this.waiters.length - 1; i >= 0; i--) {
      const waiter = this.waiters[i];
      if (!waiter.predicate(message)) continue;
      clearTimeout(waiter.timer);
      this.waiters.splice(i, 1);
      waiter.resolve(message);
    }
  }

  private failAll(error: Error): void {
    for (const waiter of this.waiters.splice(0)) {
      clearTimeout(waiter.timer);
      waiter.reject(error);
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
      const waiter: Waiter = {
        predicate,
        resolve,
        reject,
        timer: setTimeout(() => {
          const index = this.waiters.indexOf(waiter);
          if (index >= 0) this.waiters.splice(index, 1);
          reject(new Error("Timeout waiting for RPC message"));
        }, timeoutMs),
      };
      this.waiters.push(waiter);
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

  async close(): Promise<void> {
    if (this.exited) return;
    this.child.kill("SIGTERM");
    await new Promise<void>((resolve) => {
      const timer = setTimeout(() => {
        if (!this.exited) this.child.kill("SIGKILL");
        resolve();
      }, 1000);
      if (this.exited) {
        clearTimeout(timer);
        resolve();
        return;
      }
      this.child.once("exit", () => {
        clearTimeout(timer);
        resolve();
      });
    });
  }
}
