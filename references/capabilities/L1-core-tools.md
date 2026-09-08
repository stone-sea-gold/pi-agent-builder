# L1 — Core Tools

LLM-callable tools via `registerTool`. This is the workhorse of any agent.

## Pattern: single tool

```ts
import { Type } from "@sinclair/typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function (pi: ExtensionAPI) {
  pi.registerTool({
    name: "calculate",
    label: "Calculator",
    description: "Evaluate a math expression",
    parameters: Type.Object({
      expression: Type.String({ description: "Math expression, e.g. '2+2'" }),
    }),
    async execute(_id, params, _signal, _onUpdate, _ctx) {
      const result = String(eval(params.expression));
      return { content: [{ type: "text", text: result }], details: undefined };
    },
  });
}
```

## Pattern: multiple tools (one registerTool per tool)

Register each tool with its OWN TypeBox schema. Do NOT loop a single schema
over different tools — schemas differ per tool.

## TypeBox schemas
- `Type.String({ description })` — string input
- `Type.Number({ description })` — number input
- `Type.Object({ ... })` — required object of named params
- Add `description` to every field; the model reads them to decide how to call.

## Prompt shaping
- `label` and `description` are the primary behavior-defining fields.
- Optional `promptSnippet` adds a one-line snippet to the Available tools
  section of the default system prompt.
- Optional `promptGuidelines` adds guideline bullets when the tool is active.
- There is no direct `systemPrompt` API on `ExtensionAPI`; advanced prompt
  overrides belong in L4 (`before_agent_start`).

## ToolResult shape (return this from `execute`)
```ts
{ content: [{ type: "text", text: string }], details: undefined }
```
- `content` (required) — what the model sees. Text content is `{ type: "text", text: string }`.
- `details` (required) — structured data for logs/UI, NOT shown to the model. Use `undefined` when unused.

## Rules
- `execute(toolCallId, params, signal, onUpdate, ctx)` — the full 5-arg signature.
  In practice name the params you use and prefix the rest with `_`.
- `params` is typed by your TypeBox schema — destructure with confidence.
- Return `{ content, details }` — BOTH are required by `AgentToolResult`.
- `details: undefined` is fine when you have no structured metadata to expose.
