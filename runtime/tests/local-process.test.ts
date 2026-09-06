import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createLocalProcessBackend } from "../src/isolation/backends/local-process.js";

test("local process backend starts and stops a child process", async () => {
  const base = mkdtempSync(join(tmpdir(), "pi-agent-runtime-"));
  const backend = createLocalProcessBackend();
  const instance = await backend.createInstance({
    id: "test-agent",
    cwd: base,
    piHome: join(base, ".pi"),
    command: process.execPath,
    args: ["-e", "setInterval(() => {}, 1000)"],
  });

  assert.equal(instance.status, "running");
  assert.ok(instance.pid);

  await backend.destroyInstance(instance);
  assert.equal(instance.status, "stopped");
  rmSync(base, { recursive: true, force: true });
});

test("local process backend sets PI_CODING_AGENT_DIR", async () => {
  const base = mkdtempSync(join(tmpdir(), "pi-agent-runtime-"));
  const backend = createLocalProcessBackend();
  const piHome = join(base, "custom-pi-home");
  const instance = await backend.createInstance({
    id: "env-test",
    cwd: base,
    piHome,
    command: process.execPath,
    args: ["-e", "console.log(process.env.PI_CODING_AGENT_DIR)"],
    env: { PI_CODING_AGENT_DIR: piHome },
  });

  await new Promise((resolve) => setTimeout(resolve, 300));
  await backend.destroyInstance(instance);

  assert.ok(instance.logs.some((line) => line.includes(piHome)));
  rmSync(base, { recursive: true, force: true });
});
