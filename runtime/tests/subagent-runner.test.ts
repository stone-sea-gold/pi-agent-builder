import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SubagentRunner } from "../src/subagent/runner.js";
import { InstancePool } from "../src/subagent/pool.js";

function tempDir(): string {
  return mkdtempSync(join(tmpdir(), "pi-subagent-runner-"));
}

test("subagent runner runs a child process and captures output", async () => {
  const base = tempDir();
  try {
    const runner = new SubagentRunner({ maxParallel: 2, timeoutMs: 5000 });
    const result = await runner.run({
      id: "ok",
      cwd: base,
      piHome: join(base, ".pi"),
      command: process.execPath,
      args: ["-e", "console.log('subagent-ok')"],
    });
    assert.equal(result.exitCode, 0);
    assert.ok(result.stdout.includes("subagent-ok"));
    assert.ok(result.pid);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("subagent runner kills a timed out child process", async () => {
  const base = tempDir();
  try {
    const runner = new SubagentRunner({ maxParallel: 1, timeoutMs: 100 });
    const result = await runner.run({
      id: "slow",
      cwd: base,
      piHome: join(base, ".pi"),
      command: process.execPath,
      args: ["-e", "setInterval(() => {}, 1000)"],
    });
    assert.equal(result.exitCode, 124);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

test("instance pool respects maxParallel", async () => {
  const pool = new InstancePool({ maxParallel: 2 });
  let active = 0;
  let maxActive = 0;

  const tasks = Array.from({ length: 5 }, () => async () => {
    active++;
    maxActive = Math.max(maxActive, active);
    await new Promise((resolve) => setTimeout(resolve, 10));
    active--;
  });

  await pool.runAll(tasks);
  assert.ok(maxActive <= 2, `max active was ${maxActive}`);
});

test("subagent runner runs multiple child processes", async () => {
  const base = tempDir();
  try {
    const runner = new SubagentRunner({ maxParallel: 2, timeoutMs: 5000 });
    const results = await runner.runAll(
      Array.from({ length: 3 }, (_, i) => ({
        id: `multi-${i}`,
        cwd: base,
        piHome: join(base, ".pi"),
        command: process.execPath,
        args: ["-e", "console.log('multi-ok')"],
      })),
    );
    assert.equal(results.length, 3);
    for (const result of results) {
      assert.equal(result.exitCode, 0);
      assert.ok(result.stdout.includes("multi-ok"));
    }
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});
