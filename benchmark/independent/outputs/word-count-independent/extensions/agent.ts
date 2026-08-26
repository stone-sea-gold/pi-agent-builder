import { Type } from "@sinclair/typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { tools } from "./tools";

export default function (pi: ExtensionAPI) {
  // The word-count agent's single L1 tool: count(text) -> statistics string.
  pi.registerTool({
    name: "count",
    label: "Word Count",
    description: "Count the words (and characters) in a piece of text.",
    parameters: Type.Object({
      text: Type.String({ description: "The text to count words in" }),
    }),
    async execute(_id, params, _signal, _onUpdate, _ctx) {
      const out = await tools.count(params);
      return { content: [{ type: "text", text: out }], details: undefined };
    },
  });

  // Optional slash command to prove the agent is alive.
  pi.registerCommand("hello", {
    description: "Say hello",
    handler: async (_args, ctx) => {
      if (ctx.hasUI) ctx.ui.notify("Hello from your word-count agent! 👋", "info");
    },
  });
}