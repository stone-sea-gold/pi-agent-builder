import { test } from "node:test";
import assert from "node:assert/strict";
import { InstancePool } from "../src/concurrency/pool.js";

test("pool respects maxParallel", async () => {
  const pool = new InstancePool({ maxParallel: 2 });
  let active = 0;
  let maxActive = 0;

  const tasks = Array.from({ length: 5 }, () => async () => {
    active++;
    maxActive = Math.max(maxActive, active);
    await new Promise((r) => setTimeout(r, 10));
    active--;
    return maxActive;
  });

  const results = await pool.runAll(tasks);
  assert.equal(results.length, 5);
  assert.ok(maxActive <= 2, `max active was ${maxActive}`);
});

test("pool aborts task on timeout", async () => {
  const pool = new InstancePool({ maxParallel: 1, timeoutMs: 30 });
  let aborted = false;
  await pool.run(async (signal) => {
    await new Promise<void>((resolve) => {
      signal.addEventListener("abort", () => {
        aborted = true;
        resolve();
      });
    });
  });
  assert.equal(aborted, true);
});
