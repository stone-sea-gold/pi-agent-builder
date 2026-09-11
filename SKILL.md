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
3. Does it need external tools or APIs?
4. What does "done" look like? (used to build the eval)

Restate a 3-4 line spec and confirm before proceeding.

## Phase 2 — Generate

READ these references BEFORE writing any code:
- references/pi-extension-api.md  (required)
- references/capabilities/L1-core-tools.md  (required)
- references/capabilities/L2-commands-state.md  (only if state/commands needed)
- references/capabilities/L3-interactive-ui.md  (only if UI needed)
- references/capabilities/L4-events-interception.md  (only if L4 needed)
- references/capabilities/L5-advanced.md  (only for the four target capabilities)

Map the spec to:
- tools (L1) with `typebox` schemas
- tool labels, descriptions, and optional `promptSnippet` / `promptGuidelines`
- a slash command (optional, L2)
- optional capability templates:
  - MCP: copy `templates/generated/mcp/`
  - Skill: copy `templates/generated/skills/` and merge `pi.skills`
  - Subagent: copy `templates/generated/subagent/`
  - Plan Mode: copy `templates/generated/plan-mode/`
- README.md
- USER_MANUAL.md — complete Chinese user manual covering all tools/commands
- eval/cases.json + eval/run-eval.ts

Copy the base structure from `templates/project/`, then fill agent-specific
parts. For the four capabilities prefer the final self-contained code in
`templates/generated/`. NEVER import `@pi-agent-builder/runtime` in generated
projects. NEVER use `@sinclair/typebox`; use `typebox`.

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
   (L1-L2) / UI (L3) / capability module
2. Make the MINIMAL change to the relevant file
3. Update `USER_MANUAL.md` to reflect the change
4. Re-run eval and `npm run check:manual`
5. Confirm and remind the user the manual has been updated

Never regenerate the whole project for a small change. Prefer minimal diffs.

## Guardrails
- Never write code without a verified pattern; prefer Pi official examples.
- Generated projects must be self-contained and must not import `@pi-agent-builder/runtime`.
- Use `typebox`, never `@sinclair/typebox`.
- Always include `eval/` and `USER_MANUAL.md`.
- Only the four target capabilities are in scope: MCP, Native Skills, Subagent, Plan Mode.
- Do not generate OS sandbox code.
