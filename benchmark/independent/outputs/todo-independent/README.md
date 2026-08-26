# Todo Agent

A Pi extension agent that keeps a todo list, built with pi-agent-builder.

## What it does

- `add_todo(text)` — add a todo item (LLM-callable tool).
- `list_todos()` — list all todo items added so far.
- `/todos` — slash command that shows the list in the TUI.
- State lives in the extension process; each new session starts with an empty
  list (reset on `session_start`).

## Run it (2 commands)

1. Install into Pi:   `pi install .`
2. Launch:            `pi`

Then chat with it in the TUI — e.g. "add 买牛奶 to my todos", then "what's on
my list?". Watch the transcript to see its thinking and tool calls.

## Observe & edit

- Tools live in `extensions/tools.ts` (pure logic) and `extensions/agent.ts`
  (Pi registration + session reset).
- To change behavior, edit `tools.ts` / `agent.ts`, then `/reload` in pi.
- To verify it works, run the eval: `npx tsx eval/run-eval.ts`