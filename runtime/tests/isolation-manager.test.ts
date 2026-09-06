import { test } from "node:test";
import assert from "node:assert/strict";
import { IsolationManager } from "../src/isolation/manager.js";
import type { IsolationBackend, AgentInstance, AgentInstanceConfig } from "../src/isolation/types.js";

function fakeBackend(): IsolationBackend {
  return {
    id: "fake",
    async createInstance(config: AgentInstanceConfig): Promise<AgentInstance> {
      return {
        id: config.id,
        backendId: "fake",
        cwd: config.cwd,
        piHome: config.piHome,
        status: "running",
        logs: [],
      };
    },
    async destroyInstance(instance: AgentInstance): Promise<void> {
      instance.status = "stopped";
    },
  };
}

test("register backend and create instance", async () => {
  const manager = new IsolationManager();
  manager.registerBackend(fakeBackend());
  const instance = await manager.createInstance("fake", {
    id: "a",
    cwd: "/tmp/a",
    piHome: "/tmp/a/.pi",
  });
  assert.equal(instance.id, "a");
  assert.equal(instance.status, "running");
});

test("destroy instance delegates to backend", async () => {
  const manager = new IsolationManager();
  manager.registerBackend(fakeBackend());
  const instance = await manager.createInstance("fake", {
    id: "a",
    cwd: "/tmp/a",
    piHome: "/tmp/a/.pi",
  });
  await manager.destroyInstance(instance);
  assert.equal(instance.status, "stopped");
});

test("unknown backend throws", async () => {
  const manager = new IsolationManager();
  await assert.rejects(
    manager.createInstance("missing", { id: "a", cwd: "/tmp", piHome: "/tmp/.pi" }),
    /Unknown backend/,
  );
});
