import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  installLocalPackage,
  PiRpcClient,
} from "./helpers/pi-rpc.js";

test("pi discovers native skill from ./skills", async () => {
  const base = mkdtempSync(join(tmpdir(), "pi-skill-e2e-"));
  const project = join(base, "project");
  const piHome = join(base, "pi-home");
  mkdirSync(join(project, "skills", "test-skill"), { recursive: true });

  writeFileSync(
    join(project, "package.json"),
    JSON.stringify(
      {
        name: "skill-e2e",
        version: "0.1.0",
        private: true,
        pi: {
          skills: ["./skills"],
        },
      },
      null,
      2,
    ) + "\n",
    "utf-8",
  );

  writeFileSync(
    join(project, "skills", "test-skill", "SKILL.md"),
    [
      "---",
      "name: test-skill",
      "description: Skill E2E test",
      "---",
      "",
      "Reply with SKILL_OK.",
      "",
    ].join("\n"),
    "utf-8",
  );

  let client: PiRpcClient | undefined;
  try {
    installLocalPackage(project, piHome);
    client = new PiRpcClient(project, { PI_CODING_AGENT_DIR: piHome });
    const commands = await client.getCommands();
    assert.ok(
      commands.some((command) => command.name === "skill:test-skill"),
      `expected skill:test-skill in ${JSON.stringify(commands)}`,
    );
  } finally {
      client?.close();
      await new Promise((resolve) => setTimeout(resolve, 200));
      rmSync(base, {
        recursive: true,
        force: true,
        maxRetries: 5,
        retryDelay: 100,
      });
  }
});
