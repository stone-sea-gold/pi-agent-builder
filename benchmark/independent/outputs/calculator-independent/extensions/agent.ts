import { Type } from "@sinclair/typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { tools } from "./tools";

export default function (pi: ExtensionAPI) {
  // One tool, explicitly registered with its own TypeBox schema.
  pi.registerTool({
    name: "calculate",
    label: "Calculator",
    description:
      "Evaluate a math expression and return the result as a string, e.g. '2+2' -> '4'.",
    parameters: Type.Object({
      expression: Type.String({ description: "Math expression, e.g. '2+2'" }),
    }),
    async execute(_id, params, _signal, _onUpdate, _ctx) {
      const out = await tools.calculate(params);
      return { content: [{ type: "text", text: out }], details: undefined };
    },
  });

  // Optional slash command to prove the agent is alive.
  pi.registerCommand("hello", {
    description: "Say hello",
    handler: async (_args, ctx) => {
      if (ctx.hasUI) ctx.ui.notify("Calculator agent ready — ask me a math expression! 🧮", "info");
    },
  });
}