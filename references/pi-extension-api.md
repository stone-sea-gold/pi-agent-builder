# Pi Extension API — Overview

Pi (https://pi.dev) is a minimal agent harness. An "extension" is a TypeScript
module whose default export is a function receiving the `ExtensionAPI` (by
convention named `pi`). Inside that function you register tools, commands, and
event handlers.

## Loading / installing
- Load a single file: `pi -e path/to/ext.ts`
- Auto-discovered from: global `~/.pi/agent/extensions/`, project `.pi/extensions/`
- Package via `package.json` `"pi"` manifest and `pi install .` (see templates/package.json)
- TypeScript is loaded at runtime with jiti — no build step needed.

## Core signatures
- `pi.registerTool({ name, label, description, parameters, execute })` — LLM-callable tool
- `pi.registerCommand(name, { description, handler })` — slash command
- `pi.on(event, handler)` — lifecycle/tool events

## Prompt shaping (what the extension API actually supports)
There is no direct `systemPrompt` registration on `ExtensionAPI` in the
versions covered here. To influence the model's behavior, use:
- `label` / `description` on each tool (required, and visible to the model);
- optional `promptSnippet` — a one-line snippet shown in the Available tools
  section of the default system prompt;
- optional `promptGuidelines` — bullet guidelines appended to the default
  system prompt when the tool is active;
- advanced prompt overrides via `before_agent_start` (L4), only when needed.

## Tool result shape
```ts
{ content: [{ type: "text", text: string }], details: undefined }
// content (required): what the model sees.
// details (required): structured data for logs/UI, NOT shown to the model.
```

## registerTool execute signature (5 args)
```ts
async execute(toolCallId, params, signal, onUpdate, ctx) {
  return { content: [{ type: "text", text: "..." }], details: undefined };
}
```
`params` is typed by your TypeBox schema. `details` is REQUIRED — use `undefined` when unused.

## Essential imports
```ts
import { Type } from "@sinclair/typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
```

> See capabilities/L1-L5 for concrete, copy-pasteable patterns per layer.
> VERIFIED AGAINST: @earendil-works/pi-coding-agent@0.84.1 (current package-lock; earlier notes were written for 0.80.7 and the relevant signatures remain compatible).
> The benchmark compile-rate metric guards against API drift on future Pi upgrades.
