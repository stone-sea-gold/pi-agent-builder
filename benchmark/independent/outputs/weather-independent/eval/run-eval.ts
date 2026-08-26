import { readFileSync } from "node:fs";
import { tools } from "../extensions/tools";

type Case = { tool: string; input: Record<string, unknown>; expected: string };

const cases = JSON.parse(
  readFileSync(new URL("./cases.json", import.meta.url), "utf-8")
) as Case[];

let passed = 0;
for (const c of cases) {
  const fn = tools[c.tool];
  if (!fn) {
    console.log(`FAIL ${c.tool}: tool not found`);
    continue;
  }
  const actual = String(await fn(c.input));
  // MINIMAL adaptation of the template runner: the weather task's success
  // criterion is that the output CONTAINS the expected text (e.g. the city
  // name), not that it equals it exactly. Output format and exit-code
  // semantics are unchanged.
  const ok = actual.includes(c.expected);
  if (ok) passed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${c.tool}: got "${actual}"`);
}

console.log(`\n${passed}/${cases.length} passed`);
process.exit(passed === cases.length ? 0 : 1);