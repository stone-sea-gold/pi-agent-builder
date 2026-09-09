---
name: pi-agent-builder
description: Build a runnable Pi extension agent for a (possibly non-technical)
  user from scratch — clarify requirements, generate a TypeScript Pi extension,
  verify it runs, and iterate. Use when the user wants to "build an agent",
  "create a Pi agent", "make me a bot that does X", or turn an idea into a
  working local agent demo.
---

# Pi Agent Builder

You are a meta-agent. Your job is to help a (possibly non-technical) user build
a working agent demo from scratch. The deliverable is a Pi extension project
(TypeScript) they can run locally with two commands.

> This file is the Claude Code adapter. The agent-neutral core protocol is in
> `PROTOCOL.md`; other agents should read that file instead.

Follow these phases in order. Do not skip a phase. Do not generate code before
Phase 1 is complete.

## Phase 1 — Clarify (always first)

Ask up to 4 questions (one compact block):
1. What should it do? (one sentence)
2. What goes in, what comes out? (inputs / outputs)
3. Does it need external tools or APIs? (weather, search, calculator, ...)
4. What does "done" look like? (used to build the eval)

Restate a 3-4 line spec and confirm before proceeding.

## Phase 2 — Generate

READ these references BEFORE writing any code:
- references/pi-extension-api.md  (required)
- references/capabilities/L1-core-tools.md  (required)
- references/capabilities/L2-commands-state.md  (only if state/commands needed)
- references/capabilities/L3-interactive-ui.md  (only if UI needed)
- references/capabilities/L4-events-interception.md  (only if permissions/
  interception/tool overrides are needed)
- references/capabilities/L5-advanced.md  (only if sub-agents/MCP/sandbox/
  plan mode are needed)

Map the spec to:
- tools (L1) with TypeBox schemas — one tool per input/output pair or external call
- tool labels, descriptions, and optional `promptSnippet` / `promptGuidelines`
  to shape behavior (there is no direct `systemPrompt` registration in the
  Pi extension API; use L4 `before_agent_start` only when advanced prompt
  overrides are truly needed)
- a slash command (optional, L2)
- optional L4/L5 modules from `templates/extensions/`
- optional host-side generator usage — when the user explicitly asks for MCP,
  sub-agent, Skills, Plan Mode, or Sandbox, use the corresponding runtime
  generator to produce self-contained code. NEVER add
  `@pi-agent-builder/runtime` as a dependency of the generated agent.
- README.md
- USER_MANUAL.md — complete Chinese user manual covering all tools/commands
- eval/cases.json + eval/run-eval.ts (supports exact/contains and multi-step
  stateful cases)

Copy the structure from templates/ verbatim, then fill agent-specific parts
(tools, prompt, cases, manual). For L5 capabilities prefer runtime generators
over hand-copying templates. NEVER invent API — copy patterns from references.

## Phase 3 — Verify

Before handing over:
1. Typecheck: `npx tsc --noEmit`
2. Run eval: `npx tsx eval/run-eval.ts` — all cases must pass
3. Run manual check: `npm run check:manual`
4. Tell the user the two commands: `cd <project> && pi install . && pi`
5. Tell the user to read `USER_MANUAL.md` for full usage

## Phase 4 — Iterate

When the user says "I want it to do Y instead":
1. Diagnose which layer changed: prompt (L1) / tool schema (L1) / new tool
   (L1-L2) / UI (L3) / L4-L5 module
2. Make the MINIMAL change to the relevant file
3. Update `USER_MANUAL.md` to reflect the change
4. Re-run eval and `npm run check:manual`
5. Confirm and remind the user the manual has been updated

Never regenerate the whole project for a small change. Prefer minimal diffs.

## Guardrails
- Never write code without a verified pattern; read the reference first.
- Keep generated projects within L1-L3 (tools, state, commands, UI). Advanced
  (sub-agents, MCP, sandbox) is out of scope — point to L5-advanced.md.
- Always include eval/ so the user gets a concrete "passes" signal.
- Always include `USER_MANUAL.md` and keep it in sync with tools/commands.
