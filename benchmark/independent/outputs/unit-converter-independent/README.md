# Unit Converter Agent

A Pi extension agent for length unit conversion, built with pi-agent-builder.

## Run it (2 commands)

1. Install into Pi:   `pi install .`
2. Launch:            `pi`

Then chat with it in the TUI — e.g. "convert 1 km to m". Watch the
transcript to see its thinking and tool calls.

## Observe & edit

- Tools live in `extensions/tools.ts` (pure logic) and `extensions/agent.ts`
  (Pi registration + system prompt wiring).
- The `convert` tool takes `value`, `from`, and `to` (length units: m, km,
  cm, mm, mi, yd, ft, in) and returns the converted value as a string.
- To change behavior, edit `tools.ts` / `agent.ts`, then `/reload` in pi.
- To verify it works, run the eval: `npx tsx eval/run-eval.ts`