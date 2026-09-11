import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  installLocalPackage,
  PiRpcClient,
} from "./helpers/pi-rpc.js";

test(
  "pi loads plan-mode commands from a generated package",
  { timeout: 60000 },
  async () => {
    const base = mkdtempSync(join(tmpdir(), "pi-plan-mode-e2e-"));
    const project = join(base, "project");
    const piHome = join(base, "pi-home");
    mkdirSync(join(project, "extensions"), { recursive: true });

    writeFileSync(
      join(project, "package.json"),
      JSON.stringify(
        {
          name: "plan-mode-e2e",
          version: "0.1.0",
          private: true,
          pi: {
            extensions: ["./extensions/agent.ts"],
          },
          peerDependencies: {
            "@earendil-works/pi-coding-agent": "*",
            typebox: "*",
          },
        },
        null,
        2,
      ) + "\n",
      "utf-8",
    );

    writeFileSync(
      join(project, "extensions", "agent.ts"),
      [
        'import { registerPlanMode } from "./plan-mode";',
        'import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";',
        "",
        "export default function (pi: ExtensionAPI) {",
        "  registerPlanMode(pi);",
        "}",
        "",
      ].join("\n"),
      "utf-8",
    );

    // 复制本阶段生成的 plan-mode 文件
    const sourceDir = join(
      process.cwd(),
      "templates/generated/plan-mode/extensions",
    );
    for (const file of ["plan-mode.ts", "plan-mode-core.ts"]) {
      writeFileSync(
        join(project, "extensions", file),
        readFileSync(join(sourceDir, file), "utf-8"),
        "utf-8",
      );
    }

    let client: PiRpcClient | undefined;
    try {
      installLocalPackage(project, piHome);
      client = new PiRpcClient(project, { PI_CODING_AGENT_DIR: piHome });
      const commands = await client.getCommands();
      assert.ok(
        commands.some((command) => command.name === "plan"),
        JSON.stringify(commands),
      );
      assert.ok(
        commands.some((command) => command.name === "todos"),
        JSON.stringify(commands),
      );
    } finally {
      await client?.close();
      rmSync(base, { recursive: true, force: true });
    }
  },
);

test("plan mode blocks dangerous bash and tracks DONE markers", async () => {
  const commands = new Map<string, any>();
  const handlers = new Map<string, any[]>();
  let activeTools = ["read", "bash", "write", "edit"];
  const notifications: string[] = [];
  const pi = {
    registerCommand(name: string, definition: any) {
      commands.set(name, definition);
    },
    on(event: string, handler: any) {
      handlers.set(event, [...(handlers.get(event) ?? []), handler]);
    },
    getActiveTools() {
      return [...activeTools];
    },
    setActiveTools(tools: string[]) {
      activeTools = [...tools];
    },
  } as any;

  const { registerPlanMode } = await import(
    "../../templates/generated/plan-mode/extensions/plan-mode.js"
  );
  registerPlanMode(pi);

  const ctx = {
    hasUI: true,
    ui: {
      notify(message: string) {
        notifications.push(message);
      },
    },
  } as any;

  await commands.get("plan")!.handler([], ctx);
  assert.ok(!activeTools.includes("write"));
  assert.ok(!activeTools.includes("edit"));

  const toolCall = handlers.get("tool_call")![0];
  const blocked = await toolCall(
    { toolName: "bash", input: { command: "rm -rf /tmp/x" } },
    ctx,
  );
  assert.equal(blocked.block, true);

  const allowed = await toolCall(
    { toolName: "bash", input: { command: "cat README.md" } },
    ctx,
  );
  assert.equal(allowed, undefined);

  const messageEnd = handlers.get("message_end")![0];
  await messageEnd(
    {
      message: {
        role: "assistant",
        content: "Plan:\n1. Inspect parser internals\n2. Add validation logic",
      },
    },
    ctx,
  );
  await messageEnd(
    {
      message: {
        role: "assistant",
        content: "[DONE:1]",
      },
    },
    ctx,
  );
  await commands.get("todos")!.handler([], ctx);
  assert.ok(
    notifications.some((message) => message.includes("[x] 1.")),
    notifications.join("\n"),
  );
  assert.ok(
    notifications.some((message) => message.includes("[ ] 2.")),
    notifications.join("\n"),
  );
});
