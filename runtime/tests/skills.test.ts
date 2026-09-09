import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  createSkill,
  listSkills,
  parseSkillContent,
  readSkill,
} from "../src/capabilities/skills-core.js";

function tempDir() {
  return mkdtempSync(join(tmpdir(), "pi-agent-skills-"));
}

test("create skill then list/read it", () => {
  const dir = tempDir();
  try {
    createSkill(dir, {
      name: "reviewer",
      description: "Review code",
      instructions: "Be thorough.",
    });
    const skills = listSkills(dir);
    assert.equal(skills.length, 1);
    assert.equal(skills[0].name, "reviewer");
    const skill = readSkill(dir, "reviewer");
    assert.ok(skill);
    assert.ok(skill!.filePath.endsWith("SKILL.md"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("parseSkillContent extracts frontmatter", () => {
  const content = "---\nname: a\ndescription: b\n---\nBody text";
  const parsed = parseSkillContent(content);
  assert.equal(parsed.name, "a");
  assert.equal(parsed.description, "b");
  assert.equal(parsed.body, "Body text");
});

test("createSkill rejects missing description", () => {
  const dir = tempDir();
  try {
    assert.throws(() =>
      createSkill(dir, { name: "x", description: "", instructions: "y" }),
      /non-empty name and description/,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
