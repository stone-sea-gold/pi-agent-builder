import { Type } from "@sinclair/typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { tools } from "./tools";

export default function (pi: ExtensionAPI) {
  // One tool, explicitly registered with its own TypeBox schema.
  pi.registerTool({
    name: "get_weather",
    label: "Get Weather",
    description: "Get the (mock) weather for a city. Ask the user for a city name first if not provided.",
    parameters: Type.Object({
      city: Type.String({ description: "City name, e.g. 北京" }),
    }),
    async execute(_id, params, _signal, _onUpdate, _ctx) {
      const out = await tools.get_weather(params);
      return { content: [{ type: "text", text: out }], details: undefined };
    },
  });

  // Optional slash command to prove the agent is alive.
  pi.registerCommand("weather", {
    description: "Check that the weather agent is loaded",
    handler: async (_args, ctx) => {
      if (ctx.hasUI) ctx.ui.notify("Weather agent is ready ☀️ (mock data)", "info");
    },
  });
}