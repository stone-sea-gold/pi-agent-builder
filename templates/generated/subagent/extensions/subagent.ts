import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { Type } from "typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import {
  buildSubagentArgs,
  discoverAgents,
  extractFinalAssistantText,
  parseJsonLine,
  truncateText,
  type AgentConfig,
  type JsonEvent,
} from "./subagent-core";

const DEFAULT_TIMEOUT_MS = 10 * 60 * 1000;
const DEFAULT_MAX_OUTPUT_BYTES = 50 * 1024;

export interface SubAgentOptions {
  agentsDir?: string;
  timeoutMs?: number;
  maxOutputBytes?: number;
  command?: string;
  /**
   * 可选：为 subagent 指定独立 Pi home。
   * 默认不设置，以继承父进程认证环境，避免丢失 API key。
   */
  piHome?: string;
}

interface RunResult {
  text: string;
  exitCode: number;
  stderr: string;
  truncated: boolean;
}

function getPiInvocation(
  args: string[],
  command?: string,
): { command: string; args: string[] } {
  if (command) return { command, args };

  const currentScript = process.argv[1];
  if (currentScript && existsSync(currentScript)) {
    return { command: process.execPath, args: [currentScript, ...args] };
  }

  const execName = basename(process.execPath).toLowerCase();
  if (!/^(node|bun)(\.exe)?$/.test(execName)) {
    return { command: process.execPath, args };
  }

  return {
    command: process.platform === "win32" ? "pi.cmd" : "pi",
    args,
  };
}

function runPiProcess(
  agent: AgentConfig,
  task: string,
  cwd: string,
  options: {
    timeoutMs: number;
    maxOutputBytes: number;
    command?: string;
    piHome?: string;
  },
  signal?: AbortSignal,
): Promise<RunResult> {
  return new Promise<RunResult>((resolve, reject) => {
    const promptDir = mkdtempSync(join(tmpdir(), "pi-subagent-prompt-"));
    const promptPath = join(promptDir, "system.md");
    writeFileSync(promptPath, agent.systemPrompt, "utf-8");

    const args = buildSubagentArgs(agent, task, promptPath);
    const invocation = getPiInvocation(args, options.command);
    const child: ChildProcess = spawn(invocation.command, invocation.args, {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        ...process.env,
        ...(options.piHome
          ? { PI_CODING_AGENT_DIR: options.piHome }
          : {}),
      },
    });

    let stdoutBuffer = "";
    let stderr = "";
    const events: JsonEvent[] = [];
    let finished = false;
    let timedOut = false;

    const cleanup = () => {
      rmSync(promptDir, { recursive: true, force: true });
    };

    const finish = (exitCode: number) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      cleanup();
      const finalText =
        extractFinalAssistantText(events) || stderr.trim() || "(no output)";
      const truncated = truncateText(finalText, options.maxOutputBytes);
      resolve({
        text: truncated.text,
        exitCode,
        stderr,
        truncated: truncated.truncated,
      });
    };

    const onAbort = () => {
      child.kill("SIGTERM");
      setTimeout(() => {
        if (child.exitCode === null && child.signalCode === null) {
          child.kill("SIGKILL");
        }
      }, 5000);
    };

    const timer = setTimeout(() => {
      timedOut = true;
      onAbort();
    }, options.timeoutMs);

    if (signal) {
      if (signal.aborted) onAbort();
      else signal.addEventListener("abort", onAbort, { once: true });
    }

    child.stdout?.on("data", (chunk: Buffer) => {
      stdoutBuffer += String(chunk);
      const lines = stdoutBuffer.split("\n");
      stdoutBuffer = lines.pop() ?? "";
      for (const line of lines) {
        const event = parseJsonLine(line);
        if (event) events.push(event);
      }
    });

    child.stderr?.on("data", (chunk: Buffer) => {
      stderr += String(chunk);
    });

    child.on("error", (error) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      cleanup();
      reject(error);
    });

    child.on("close", (code) => {
      if (stdoutBuffer.trim()) {
        const event = parseJsonLine(stdoutBuffer);
        if (event) events.push(event);
      }
      finish(timedOut ? 124 : code ?? 1);
    });
  });
}

export function registerSubAgent(
  pi: ExtensionAPI,
  options: SubAgentOptions = {},
): void {
  const agentsDir = options.agentsDir ?? join(process.cwd(), "agents");
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxOutputBytes = options.maxOutputBytes ?? DEFAULT_MAX_OUTPUT_BYTES;

  pi.registerTool({
    name: "run_subagent",
    label: "Run Subagent",
    description:
      "Delegate a task to a specialized agent defined in ./agents/*.md.",
    parameters: Type.Object({
      agent: Type.String({ description: "Agent name from ./agents/*.md" }),
      task: Type.String({ description: "Task to delegate" }),
    }),
    async execute(_id, params, signal, _onUpdate, ctx) {
      const agents = discoverAgents(agentsDir);
      const agent = agents.find((item) => item.name === params.agent);
      if (!agent) {
        const available = agents.map((item) => item.name).join(", ") || "(none)";
        return {
          content: [
            {
              type: "text",
              text: `Unknown agent "${params.agent}". Available: ${available}`,
            },
          ],
          details: { found: false },
          isError: true,
        };
      }

      const result = await runPiProcess(
        agent,
        params.task,
        ctx.cwd ?? process.cwd(),
        {
          timeoutMs,
          maxOutputBytes,
          command: options.command,
          piHome: options.piHome,
        },
        signal,
      );

      return {
        content: [{ type: "text", text: result.text }],
        details: {
          agent: agent.name,
          exitCode: result.exitCode,
          stderr: result.stderr,
          truncated: result.truncated,
        },
        isError: result.exitCode !== 0,
      };
    },
  });
}
