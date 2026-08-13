# My Agent

A Pi extension agent, built with pi-agent-builder.

## Run it (2 commands)

1. Install into Pi:   `pi install .`
2. Launch:            `pi`

Then chat with it in the TUI. Watch the transcript to see its thinking and
tool calls.

## Observe & edit

- Tools live in `extensions/tools.ts` (pure logic) and `extensions/agent.ts`
  (Pi registration + system prompt wiring).
- To change behavior, edit `tools.ts` / `agent.ts`, then `/reload` in pi.
- To verify it works, run the eval: `npx tsx eval/run-eval.ts`
