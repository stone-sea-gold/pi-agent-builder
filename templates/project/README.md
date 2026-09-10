# {{AGENT_NAME}}

{{AGENT_DESCRIPTION}}

> 完整使用说明请阅读 **[USER_MANUAL.md](./USER_MANUAL.md)**。

## Run it (2 commands)

1. Install into Pi:   `pi install .`
2. Launch:            `pi`

Then chat with it in the TUI. Watch the transcript to see its thinking and
tool calls.

## Get help

Inside Pi, type:

```text
/help
```

It will tell you to read `USER_MANUAL.md` and list the currently available
tools and commands.

## Observe & edit

- Tools live in `extensions/tools.ts` (pure logic) and `extensions/agent.ts`
  (Pi registration + system prompt wiring).
- To change behavior, edit `tools.ts` / `agent.ts`, then `/reload` in pi.
- To verify it works, run the eval: `npx tsx eval/run-eval.ts`
- After changing tools/commands, update `USER_MANUAL.md` and run:

```bash
npm run check:manual
```

## Capabilities

This generated agent may include any of these capabilities, copied into the
project during generation:

- MCP: `extensions/mcp.ts` + `mcp.json`
- Native Skills: `skills/` + `pi.skills` in `package.json`
- Subagent: `extensions/subagent.ts` + `agents/`
- Plan Mode: `extensions/plan-mode.ts` + `extensions/plan-mode-core.ts`

The generated agent must stay self-contained and must **not** import
`@pi-agent-builder/runtime`.
