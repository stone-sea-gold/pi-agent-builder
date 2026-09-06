import { test } from "node:test";
import assert from "node:assert/strict";
import { PluginRegistry } from "../src/registry.js";
import type { PiAgentPlugin } from "../src/types.js";

function makePlugin(id = "p1"): PiAgentPlugin {
  return {
    id,
    name: id,
    version: "0.0.1",
    activate: async () => {},
  };
}

test("register and list plugins", () => {
  const registry = new PluginRegistry();
  registry.register(makePlugin("a"));
  registry.register(makePlugin("b"));
  assert.equal(registry.list().length, 2);
});

test("register duplicate id throws", () => {
  const registry = new PluginRegistry();
  registry.register(makePlugin("a"));
  assert.throws(() => registry.register(makePlugin("a")), /already registered/);
});

test("activate calls plugin.activate", async () => {
  const registry = new PluginRegistry();
  let activated = 0;
  registry.register({
    ...makePlugin("a"),
    activate: async () => { activated++; },
  });
  await registry.activateAll({} as any);
  assert.equal(activated, 1);
});
