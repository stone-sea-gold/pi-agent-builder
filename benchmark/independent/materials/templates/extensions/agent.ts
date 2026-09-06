import { Type } from "@sinclair/typebox";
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
  // Plugin library integration (ON-DEMAND ONLY)
  // ============================================================================
  // Do NOT activate all plugins by default. Only wire the plugins the user
  // explicitly asked for. For example:
  //
  // 1. If the user needs MCP tools:
  //    - Add this dependency to package.json:
  //        "@pi-agent-builder/runtime": "file:../../runtime"
  //    - Import and activate ONLY the MCP capability:
  //        import { createMCPCapability } from "@pi-agent-builder/runtime";
  //        await createMCPCapability({
  //          testMode: true,
  //          servers: [],
  //        }).activate({ pi, config: {} });
  //
  // 2. If the user needs sub-agent delegation:
  //    - Add the same runtime dependency if not already present.
  //    - Import and activate ONLY the sub-agent capability:
  //        import { createSubAgentCapability } from "@pi-agent-builder/runtime";
  //        await createSubAgentCapability({
  //          testMode: true,
  //        }).activate({ pi, config: {} });
  //
  // Never import or activate every plugin just because the runtime package is
  // available. Unused plugins consume memory, registration time, and may add
  // unwanted tools to the agent.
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
