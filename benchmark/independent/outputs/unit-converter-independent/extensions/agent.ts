import { Type } from "@sinclair/typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { tools } from "./tools";

export default function (pi: ExtensionAPI) {
  // One tool, explicitly registered with its own TypeBox schema.
  pi.registerTool({
    name: "convert",
    label: "Unit Converter",
    description:
      "Convert a length value from one unit to another. Supported units: m, km, cm, mm, mi, yd, ft, in.",
    parameters: Type.Object({
      value: Type.Number({ description: "The numeric value to convert" }),
      from: Type.String({ description: "Source length unit, e.g. 'km' or 'cm'" }),
      to: Type.String({ description: "Target length unit, e.g. 'm'" }),
    }),
    async execute(_id, params, _signal, _onUpdate, _ctx) {
      const out = await tools.convert(params);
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