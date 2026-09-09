import { test } from "node:test";
import assert from "node:assert/strict";
import { createIsolationSandbox } from "../src/capabilities/sandbox.js";

test("isolation sandbox runs two isolated instances concurrently", async () => {
  const sandbox = createIsolationSandbox({ maxParallel: 2, timeoutMs: 5000 });
  const instances = await sandbox.runAll(
    [
      { id: "a", cwd: process.cwd(), piHome: process.cwd() },
      { id: "b", cwd: process.cwd(), piHome: process.cwd() },
    ],
    async (instance) => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      assert.ok(instance.pid);
    },
  );
  assert.equal(instances.length, 2);
});
