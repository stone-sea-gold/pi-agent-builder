import { Type } from "@sinclair/typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { tools } from "./tools";

export default function (pi: ExtensionAPI) {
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

  // Optional slash command to prove the agent is alive.
  pi.registerCommand("hello", {
    description: "Say hello",
    handler: async (_args, ctx) => {
      if (ctx.hasUI) ctx.ui.notify("Hello from your agent! 👋", "info");
    },
  });
}
