# L4 — Events & Interception (directory + pointers)

MVP does NOT deep-integrate L4. This file documents the surface so the
capability library can grow without changing the protocol.

## API surface (pointers)
- `pi.on(event, handler)` — events: `session_start`, `tool_call`, `agent_start`,
  `agent_end`, `message_end`, `before_agent_start`, `context`.
- Tool override / permission gate — see Pi example `tool-override.ts` and
  `permission-gate.ts` in `packages/coding-agent/examples/extensions/`.
- Typed narrowing: `isToolCallEventType("bash", event)`.

## To promote to full coverage
Copy the example, verify against the installed Pi version, then replace this
stub with concrete patterns (as done for L1-L3).
