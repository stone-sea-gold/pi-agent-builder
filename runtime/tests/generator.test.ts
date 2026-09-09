import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, existsSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GeneratorRegistry } from "../src/generator/registry.js";
import { applyPartialUpdate, writeGeneratedFiles } from "../src/generator/writer.js";
import type { CapabilityGenerator, GenerateContext, GeneratedFile } from "../src/generator/types.js";

function makeGenerator(): CapabilityGenerator {
  return {
    id: "test-gen",
    name: "Test Generator",
    version: "0.0.1",
    generate(_ctx, config: any) {
      return [{ path: "extensions/test.ts", content: `export const value = ${JSON.stringify(config)};` }];
    },
  };
}

test("GeneratorRegistry registers and invokes generators", async () => {
  const registry = new GeneratorRegistry();
  registry.register(makeGenerator());
  const files = await registry.generate("test-gen", {} as GenerateContext, { a: 1 });
  assert.equal(files.length, 1);
  assert.match(files[0].content, /a/);
});

test("GeneratorRegistry rejects duplicate ids", () => {
  const registry = new GeneratorRegistry();
  registry.register(makeGenerator());
  assert.throws(() => registry.register(makeGenerator()), /already registered/);
});

test("writeGeneratedFiles writes files", () => {
  const dir = mkdtempSync(join(tmpdir(), "pi-gen-"));
  try {
    const files: GeneratedFile[] = [
      { path: "a.ts", content: "export {};" },
      { path: "nested/b.ts", content: "export {};" },
    ];
    writeGeneratedFiles(dir, files);
    assert.ok(existsSync(join(dir, "a.ts")));
    assert.ok(existsSync(join(dir, "nested/b.ts")));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("applyPartialUpdate skips unchanged files", () => {
  const dir = mkdtempSync(join(tmpdir(), "pi-partial-"));
  try {
    const files: GeneratedFile[] = [{ path: "a.ts", content: "same" }];
    writeGeneratedFiles(dir, files);
    const first = applyPartialUpdate(dir, files);
    assert.equal(first.written.length, 0);
    assert.equal(first.skipped.length, 1);

    const second = applyPartialUpdate(dir, [{ path: "a.ts", content: "changed" }]);
    assert.equal(second.written.length, 1);
    assert.equal(readFileSync(join(dir, "a.ts"), "utf-8"), "changed");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
