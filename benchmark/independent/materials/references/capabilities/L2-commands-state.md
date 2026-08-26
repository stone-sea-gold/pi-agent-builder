# L2 — Slash Commands & Stateful Tools

## Pattern: slash command

```ts
pi.registerCommand("greet", {
  description: "Greet the user",
  handler: async (args, ctx) => {
    const name = args.trim() || "World";
    ctx.ui.notify(`Hello, ${name}! 👋`, "info");
  },
});
```
Test by typing `/greet Alice` in the pi session.

## Pattern: stateful tool (closure state)

Keep state in a closure variable; reset per session start via `pi.on`:

```ts
export default function (pi: ExtensionAPI) {
  const items: string[] = [];

  pi.registerTool({
    name: "add_todo",
    label: "Add Todo",
    description: "Add an item to the todo list",
    parameters: Type.Object({ text: Type.String({ description: "Todo text" }) }),
    async execute(_id, params, _signal, _onUpdate, _ctx) {
      items.push(params.text);
      return { content: [{ type: "text", text: `Added: ${params.text}` }], details: undefined };
    },
  });

  pi.registerTool({
    name: "list_todos",
    label: "List Todos",
    description: "List all todo items",
    parameters: Type.Object({}),
    async execute(_id, _params, _signal, _onUpdate, _ctx) {
      const text = items.length ? items.join("\n") : "(empty)";
      return { content: [{ type: "text", text }], details: undefined };
    },
  });

  pi.on("session_start", async () => { items.length = 0; });
}
```

## Rules
- State lives in closure variables inside the default-export function.
- Reset state on `session_start` so a new conversation starts clean.
- Slash commands are user-facing; tools are model-facing. Use both where helpful.
