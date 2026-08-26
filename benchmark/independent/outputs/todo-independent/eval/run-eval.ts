import { readFileSync } from "node:fs";
import { tools, resetTodos } from "../extensions/tools";

type Step = { tool: string; input: Record<string, unknown> };
type Case = {
  name?: string;
  steps: Step[];
  expected?: string;
  expected_contains?: string;
};

// This task is STATEFUL: a case can be a sequence of tool calls (e.g.
// add_todo("买牛奶") then list_todos()). Each case is an isolated scenario:
// state is reset before its steps run, mirroring the session_start reset.
const cases = JSON.parse(
  readFileSync(new URL("./cases.json", import.meta.url), "utf-8")
) as Case[];

let passed = 0;
for (const c of cases) {
  const label = c.name ?? c.steps.map((s) => s.tool).join(" → ");
  resetTodos();
  let last = "";
  let error: string | undefined;
  for (const s of c.steps) {
    const fn = tools[s.tool];
    if (!fn) {
      error = `tool not found: ${s.tool}`;
      break;
    }
    last = String(await fn(s.input));
  }
  let ok = !error;
  if (ok && c.expected !== undefined) ok = last === c.expected;
  if (ok && c.expected_contains !== undefined) ok = last.includes(c.expected_contains);
  if (ok) passed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${label}: got "${last}"${error ? ` (${error})` : ""}`);
}

console.log(`\n${passed}/${cases.length} passed`);
process.exit(passed === cases.length ? 0 : 1);