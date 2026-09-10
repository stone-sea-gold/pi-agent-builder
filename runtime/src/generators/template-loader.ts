import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { GeneratedFile } from "../generator/types.js";

const TEMPLATES_ROOT = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "..",
  "templates",
  "generated",
);

export function loadTemplateFiles(
  capability: string,
  paths: string[],
): GeneratedFile[] {
  return paths.map((path) => ({
    path,
    content: readFileSync(join(TEMPLATES_ROOT, capability, path), "utf-8"),
  }));
}
