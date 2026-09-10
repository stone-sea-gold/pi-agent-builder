import { Type } from "typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { tools } from "./tools";

export default async function (pi: ExtensionAPI) {
  // One tool, explicitly registered with its own TypeBox schema.
  pi.registerTool({
    name: "echo",
    label: "Echo",
    description: "Echo the given message back to the user.",
    parameters: Type.Object({
      message: Type.String({ description: "The message to echo" }),
    }),
    async execute(_id, params, _signal, _onUpdate, _ctx) {
      const out = await tools.echo(params);
      return { content: [{ type: "text", text: out }], details: undefined };
    },
  });

  // ============================================================================
  // Optional capability integration (ON-DEMAND ONLY)
  // ============================================================================
  // Generated agents must be self-contained and must NOT import
  // @pi-agent-builder/runtime.
  //
  // 1. If the user needs MCP tools:
  //    - Copy templates/generated/mcp/extensions/mcp.ts and mcp-core.ts
  //    - Copy mcp.example.json as mcp.json
  //    - Call `await registerMCP(pi);`
  //
  // 2. If the user needs sub-agent delegation:
  //    - Copy templates/generated/subagent/extensions/subagent.ts and subagent-core.ts
  //    - Copy agents/ directory
  //    - Call `registerSubAgent(pi);`
  //
  // 3. If the user needs plan mode:
  //    - Copy templates/generated/plan-mode/extensions/plan-mode.ts and plan-mode-core.ts
  //    - Call `registerPlanMode(pi);`
  //
  // 4. If the user needs native skills:
  //    - Copy templates/generated/skills/skills/ to the project
  //    - Merge "pi.skills": ["./skills"] into package.json
  // ============================================================================

  // Optional slash command to prove the agent is alive.
  pi.registerCommand("hello", {
    description: "Say hello",
    handler: async (_args, ctx) => {
      if (ctx.hasUI) ctx.ui.notify("Hello from your agent! 👋", "info");
    },
  });

  // Help command: directs users to the manual and lists available capabilities.
  pi.registerCommand("help", {
    description: "Show how to use this agent and point to USER_MANUAL.md",
    handler: async (_args, ctx) => {
      const toolList = Object.keys(tools).join(", ") || "(none)";
      const commandList = ["hello", "help"].join(", ");
      const message =
        `请阅读 USER_MANUAL.md 获取完整使用说明。\n\n` +
        `可用工具：${toolList}\n` +
        `可用命令：/${commandList}`;
      if (ctx.hasUI) {
        ctx.ui.notify(message, "info");
      } else {
        console.log(message);
      }
    },
  });
}
