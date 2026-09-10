import { readFileSync } from "node:fs";
import * as toolsModule from "../extensions/tools";

type ToolInput = Record<string, unknown>;
type Step = { tool: string; input: ToolInput };
type Case = {
  name?: string;
  tool?: string;
  input?: ToolInput;
  expected?: string;
  expected_contains?: string;
  match?: "exact" | "contains";
  steps?: Step[];
};

const cases = JSON.parse(
  readFileSync(new URL("./cases.json", import.meta.url), "utf-8")
) as Case[];

const tools: Record<string, (input: ToolInput) => unknown> = toolsModule.tools;
const statefulReset =
  (toolsModule as { reset?: () => void }).reset ??
  (toolsModule as { resetTodos?: () => void }).resetTodos;

let passed = 0;
for (const [index, c] of cases.entries()) {
  statefulReset?.();

  const label =
    c.name ??
    (c.steps ? c.steps.map((s) => s.tool).join(" → ") : c.tool ?? `case ${index + 1}`);

  let last = "";
  let error: string | undefined;

  if (c.steps) {
    if (c.steps.length === 0) {
      error = "steps must not be empty";
    } else {
      for (const step of c.steps) {
        const fn = tools[step.tool];
        if (!fn) {
          error = `tool not found: ${step.tool}`;
          break;
        }
        last = String(await fn(step.input ?? {}));
      }
    }
  } else if (c.tool) {
    const fn = tools[c.tool];
    if (!fn) {
      error = `tool not found: ${c.tool}`;
    } else {
      last = String(await fn(c.input ?? {}));
    }
  } else {
    error = "case must define either tool or steps";
  }

  let ok = !error;
  if (ok) {
    const mode = c.match ?? (c.expected_contains !== undefined ? "contains" : "exact");
    if (mode === "contains") {
      const needle = c.expected_contains ?? c.expected;
      if (needle !== undefined) ok = last.includes(needle);
    } else if (c.expected !== undefined) {
      ok = last === c.expected;
    }
  }

  if (ok) passed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${label}: got "${last}"${error ? ` (${error})` : ""}`);
}

console.log(`\n${passed}/${cases.length} passed`);
process.exit(passed === cases.length ? 0 : 1);
