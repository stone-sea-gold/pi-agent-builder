// File writer helpers for generator output. Supports dry-run and local partial
// updates so modifying an existing agent does not require full regeneration.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import type { GeneratedFile } from "./types.js";

export interface WriteOptions {
  dryRun?: boolean;
}

export function resolveOutputPath(outputDir: string, path: string): string {
  const base = resolve(outputDir);
  const target = resolve(base, path);
  if (!target.startsWith(base)) {
    throw new Error(`Refusing to write outside output dir: ${path}`);
  }
  return target;
}

export function writeGeneratedFiles(
  outputDir: string,
  files: GeneratedFile[],
  options: WriteOptions = {},
): string[] {
  const written: string[] = [];
  for (const file of files) {
    const target = resolveOutputPath(outputDir, file.path);
    if (options.dryRun) {
      written.push(target);
      continue;
    }
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, file.content, "utf-8");
    written.push(target);
  }
  return written;
}

export function applyPartialUpdate(
  outputDir: string,
  files: GeneratedFile[],
  options: WriteOptions = {},
): { written: string[]; skipped: string[] } {
  const written: string[] = [];
  const skipped: string[] = [];
  const existing = new Map<string, string>();

  // Load current files first so we can skip unchanged content.
  for (const file of files) {
    const target = resolveOutputPath(outputDir, file.path);
    if (existsSync(target)) {
      existing.set(target, readFileSync(target, "utf-8"));
    }
  }

  for (const file of files) {
    const target = resolveOutputPath(outputDir, file.path);
    if (existing.has(target) && existing.get(target) === file.content) {
      skipped.push(target);
      continue;
    }
    if (options.dryRun) {
      written.push(target);
      continue;
    }
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, file.content, "utf-8");
    written.push(target);
  }

  return { written, skipped };
}
