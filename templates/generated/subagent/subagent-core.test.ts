import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  buildSubagentArgs,
  discoverAgents,
  extractFinalAssistantText,
  parseFrontmatter,
  parseJsonLine,
  truncateText,
} from "./extensions/subagent-core.js";

test("parseFrontmatter extracts data and body", () => {
  const parsed = parseFrontmatter(
    "---\nname: worker\ndescription: test\nmodel: deepseek-v4-flash\n---\n\nDo work.",
  );
  assert.equal(parsed.data.name, "worker");
  assert.equal(parsed.data.model, "deepseek-v4-flash");
  assert.equal(parsed.body, "Do work.");
});

test("discoverAgents reads markdown files", () => {
  const dir = mkdtempSync(join(tmpdir(), "pi-agents-"));
  try {
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, "worker.md"),
      "---\nname: worker\ndescription: test\ntools: read, grep\n---\n\nBody",
      "utf-8",
    );
    writeFileSync(join(dir, "invalid.md"), "---\ndescription: no name\n---\n", "utf-8");
    const agents = discoverAgents(dir);
    assert.equal(agents.length, 1);
    assert.equal(agents[0].name, "worker");
    assert.deepEqual(agents[0].tools, ["read", "grep"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("parseJsonLine ignores invalid lines", () => {
  assert.equal(parseJsonLine("not json"), undefined);
  assert.deepEqual(parseJsonLine('{"type":"agent_start"}'), { type: "agent_start" });
});

test("extractFinalAssistantText returns last assistant text", () => {
  const text = extractFinalAssistantText([
    { message: { role: "assistant", content: [{ type: "text", text: "first" }] } },
    { message: { role: "assistant", content: [{ type: "text", text: "SUBAGENT_OK" }] } },
  ]);
  assert.equal(text, "SUBAGENT_OK");
});

test("truncateText respects max bytes", () => {
  const result = truncateText("x".repeat(100), 10);
  assert.equal(result.truncated, true);
  assert.ok(result.text.includes("[Output truncated"));
});

test("buildSubagentArgs uses official json mode", () => {
  const args = buildSubagentArgs(
    {
      name: "worker",
      description: "test",
      model: "deepseek-v4-flash",
      tools: ["read", "grep"],
      systemPrompt: "Body",
      filePath: "/tmp/worker.md",
    },
    "do work",
    "/tmp/prompt.md",
  );
  assert.deepEqual(args, [
    "--mode",
    "json",
    "-p",
    "--no-session",
    "--model",
    "deepseek-v4-flash",
    "--tools",
    "read,grep",
    "--append-system-prompt",
    "/tmp/prompt.md",
    "Task: do work",
  ]);
});

test("buildSubagentArgs includes provider when present", () => {
  const args = buildSubagentArgs(
    {
      name: "worker",
      description: "test",
      provider: "deepseek",
      model: "deepseek-v4-flash",
      systemPrompt: "Body",
      filePath: "/tmp/worker.md",
    },
    "do work",
    "/tmp/prompt.md",
  );
  assert.deepEqual(args.slice(0, 6), [
    "--mode",
    "json",
    "-p",
    "--no-session",
    "--provider",
    "deepseek",
  ]);
});
