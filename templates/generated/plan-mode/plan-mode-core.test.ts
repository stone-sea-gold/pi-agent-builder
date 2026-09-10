import { test } from "node:test";
import assert from "node:assert/strict";
import {
  extractDoneSteps,
  extractTodoItems,
  isSafeCommand,
  markCompletedSteps,
} from "./extensions/plan-mode-core.js";

test("isSafeCommand allows read-only commands", () => {
  assert.equal(isSafeCommand("cat README.md"), true);
  assert.equal(isSafeCommand("grep -n todo src/index.ts"), true);
  assert.equal(isSafeCommand("git status"), true);
});

test("isSafeCommand blocks destructive commands", () => {
  assert.equal(isSafeCommand("rm -rf /tmp/x"), false);
  assert.equal(isSafeCommand("git commit -m test"), false);
  assert.equal(isSafeCommand("npm install"), false);
  assert.equal(isSafeCommand("sudo reboot"), false);
});

test("extractTodoItems extracts numbered plan steps", () => {
  const items = extractTodoItems(
    "Plan:\n1. Read the parser\n2. Add validation\n3. Run tests",
  );
  assert.equal(items.length, 3);
  assert.equal(items[0].step, 1);
  assert.equal(items[0].completed, false);
});

test("extractDoneSteps and markCompletedSteps track progress", () => {
  const items = extractTodoItems("Plan:\n1. Inspect the parser\n2. Add validation logic");
  assert.deepEqual(extractDoneSteps("[DONE:1] [DONE:2]"), [1, 2]);
  const count = markCompletedSteps("[DONE:1]", items);
  assert.equal(count, 1);
  assert.equal(items[0].completed, true);
  assert.equal(items[1].completed, false);
});
