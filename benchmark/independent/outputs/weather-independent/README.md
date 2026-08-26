# Weather Agent

A Pi extension agent that answers weather queries with mock data (no real API),
built with pi-agent-builder.

## Run it (2 commands)

1. Install into Pi:   `pi install .`
2. Launch:            `pi`

Then chat with it in the TUI — ask e.g. "北京天气怎么样？" and watch the
transcript to see the `get_weather` tool call.

## What it does

- Input: a city name (e.g. 北京).
- Output: a mock weather string for that city.
- Tool: `get_weather(city) → weather string` (built-in mock dataset for a few
  cities; unknown cities get a friendly fallback message).

## Observe & edit

- Tools live in `extensions/tools.ts` (pure logic + mock dataset) and
  `extensions/agent.ts` (Pi registration + system prompt wiring).
- To change behavior, edit `tools.ts` / `agent.ts`, then `/reload` in pi.
- To verify it works, run the eval: `npx tsx eval/run-eval.ts`