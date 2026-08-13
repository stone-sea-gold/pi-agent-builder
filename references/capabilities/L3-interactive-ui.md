# L3 — Interactive UI

User-facing UI helpers on the command context `ctx`. Guard with `ctx.hasUI`.

## Pattern: notify

```ts
pi.registerCommand("status", {
  description: "Show status",
  handler: async (_args, ctx) => {
    if (ctx.hasUI) ctx.ui.notify("All good", "info");
  },
});
```

## Pattern: select (single choice)

```ts
pi.registerCommand("pick", {
  description: "Pick an option",
  handler: async (_args, ctx) => {
    const choice = await ctx.ui.select("Choose:", ["A", "B", "C"]);
    if (ctx.hasUI) ctx.ui.notify(`You chose ${choice}`, "info");
  },
});
```

## Pattern: custom / questionnaire

For multi-field input, use `ctx.ui.custom(...)` (see the Pi example
`questionnaire.ts`). Keep v1 usage to `notify` + `select`; `custom` is
available but rarely needed for simple agents.

## Rules
- Always check `ctx.hasUI` before touching `ctx.ui` (UI may be absent in RPC/print mode).
- `notify` message types: `"info" | "warning" | "error"` (there is NO `"success"`).
- `select` returns `Promise<string | undefined>` — `undefined` means the user dismissed the dialog.
- UI helpers are for the USER, not for the model — keep model data in `content`.
