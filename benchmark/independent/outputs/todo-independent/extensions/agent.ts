import { Type } from "@sinclair/typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { tools, resetTodos } from "./tools";

export default function (pi: ExtensionAPI) {
  // Add a todo item. Stateful: items accumulate in module-level state.
  pi.registerTool({
    name: "add_todo",
    label: "Add Todo",
    description: "Add an item to the todo list",
    parameters: Type.Object({
      text: Type.String({ description: "The todo text to add" }),
    }),
    async execute(_id, params, _signal, _onUpdate, _ctx) {
      const out = await tools.add_todo(params);
      return { content: [{ type: "text", text: out }], details: undefined };
    },
  });

  // List all todo items added so far.
  pi.registerTool({
    name: "list_todos",
    label: "List Todos",
    description: "List all todo items added so far",
    parameters: Type.Object({}),
    async execute(_id, _params, _signal, _onUpdate, _ctx) {
      const out = await tools.list_todos({});
      return { content: [{ type: "text", text: out }], details: undefined };
    },
  });

  // Start each conversation with an empty todo list.
  pi.on("session_start", async () => {
    resetTodos();
  });

  // Optional slash command to show the list on demand.
  pi.registerCommand("todos", {
    description: "Show the current todo list",
    handler: async (_args, ctx) => {
      const out = await tools.list_todos({});
      if (ctx.hasUI) ctx.ui.notify(out, "info");
    },
  });
}