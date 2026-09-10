import { test } from "node:test";
import assert from "node:assert/strict";
import { registerPlanMode } from "./extensions/plan-mode.js";

function fakePi() {
  const commands = new Map<string, any>();
  const handlers = new Map<string, any[]>();
  let activeTools = ["read", "bash", "write", "edit"];
  const notifications: string[] = [];

  const pi = {
    commands,
    handlers,
    notifications,
    registerCommand(name: string, definition: any) {
      commands.set(name, definition);
    },
    on(event: string, handler: any) {
      handlers.set(event, [...(handlers.get(event) ?? []), handler]);
    },
    getActiveTools() {
      return [...activeTools];
    },
    setActiveTools(tools: string[]) {
      activeTools = [...tools];
    },
    activeTools() {
      return [...activeTools];
    },
  } as any;

  return pi;
}

function fakeCtx(pi: any) {
  return {
    hasUI: true,
    ui: {
      notify(message: string) {
        pi.notifications.push(message);
      },
    },
  } as any;
}

test("plan mode disables write and edit", async () => {
  const pi = fakePi();
  registerPlanMode(pi);
  const ctx = fakeCtx(pi);

  await pi.commands.get("plan").handler([], ctx);
  assert.ok(!pi.activeTools().includes("write"));
  assert.ok(!pi.activeTools().includes("edit"));

  await pi.commands.get("plan").handler([], ctx);
  assert.ok(pi.activeTools().includes("write"));
  assert.ok(pi.activeTools().includes("edit"));
});

test("plan mode blocks dangerous bash and allows safe bash", async () => {
  const pi = fakePi();
  registerPlanMode(pi);
  const ctx = fakeCtx(pi);
  const handler = pi.handlers.get("tool_call")[0];
  await pi.commands.get("plan").handler([], ctx);

  const blocked = await handler(
    { toolName: "bash", input: { command: "rm -rf /tmp/x" } },
    ctx,
  );
  assert.equal(blocked.block, true);

  const allowed = await handler(
    { toolName: "bash", input: { command: "cat README.md" } },
    ctx,
  );
  assert.equal(allowed, undefined);
});

test("plan mode extracts plan steps and done markers", async () => {
  const pi = fakePi();
  registerPlanMode(pi);
  const ctx = fakeCtx(pi);
  const handler = pi.handlers.get("message_end")[0];

  await handler(
    {
      message: {
        role: "assistant",
        content: "Plan:\n1. Inspect parser internals\n2. Validate schema design",
      },
    },
    ctx,
  );
  await pi.commands.get("todos").handler([], ctx);
  assert.ok(
    pi.notifications.some(
      (message: string) =>
        message.includes("Inspect parser internals") &&
        message.includes("Validate schema design"),
    ),
  );

  await handler(
    {
      message: {
        role: "assistant",
        content: "[DONE:1]",
      },
    },
    ctx,
  );
  await pi.commands.get("todos").handler([], ctx);
  const last = pi.notifications[pi.notifications.length - 1];
  assert.ok(last.includes("[x] 1."));
  assert.ok(last.includes("[ ] 2."));
});
