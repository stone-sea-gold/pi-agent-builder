import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  installLocalPackage,
  PiRpcClient,
} from "./helpers/pi-rpc.js";

test("pi discovers native skill via pi.skills fragment", async () => {
  const base = mkdtempSync(join(tmpdir(), "pi-skill-e2e-"));
  const project = join(base, "project");
  const piHome = join(base, "pi-home");
  const customSkills = "custom-skills";
  mkdirSync(join(project, customSkills, "test-skill"), { recursive: true });

  const fragmentPath = join(
    process.cwd(),
    "templates",
    "generated",
    "skills",
    "package.fragment.json",
  );
  const fragment = JSON.parse(readFileSync(fragmentPath, "utf-8")) as {
    pi?: { skills?: string[] };
  };
  const skillDirs = fragment.pi?.skills ?? ["./skills"];
  assert.ok(
    skillDirs.includes("./skills"),
    `expected fragment to contain "./skills", got ${JSON.stringify(skillDirs)}`,
  );
  const adaptedSkillDirs = skillDirs.map((dir) =>
    dir === "./skills" ? `./${customSkills}` : dir,
  );

  const pkg = {
    name: "skill-e2e",
    version: "0.1.0",
    private: true,
    ...fragment,
    pi: {
      ...(fragment.pi ?? {}),
      skills: adaptedSkillDirs,
    },
  };
  writeFileSync(
    join(project, "package.json"),
    JSON.stringify(pkg, null, 2) + "\n",
    "utf-8",
  );

  writeFileSync(
    join(project, customSkills, "test-skill", "SKILL.md"),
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
    await client?.close();
    rmSync(base, {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 100,
    });
  }
});
