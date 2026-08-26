# Calculator Agent

A Pi extension agent, built with pi-agent-builder.

What it does: given a math expression such as `2+2`, it computes the result
and replies with the result string (`"4"`). A single L1 tool,
`calculate(expression)`, does all the work.

## Run it (2 commands)

1. Install into Pi:   `pi install .`
2. Launch:            `pi`

Then chat with it in the TUI. Watch the transcript to see its thinking and
tool calls. Try asking: "What is 2+2?" or "calculate 3*3".

## Observe & edit

- Tools live in `extensions/tools.ts` (pure logic, including input validation)
  and `extensions/agent.ts` (Pi registration + TypeBox schema).
- To change behavior, edit `tools.ts` / `agent.ts`, then `/reload` in pi.
- To verify it works, run the eval: `npx tsx eval/run-eval.ts`