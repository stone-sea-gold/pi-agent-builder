import { readFileSync } from "node:fs";
import { tools } from "../extensions/tools.ts";

// Minimal extension over the template runner: a case may use
// "match": "contains" when the spec's success criterion is a substring
// (e.g. "count('hello world') result contains '2'"). Default is exact match.
type Case = {
  tool: string;
  input: Record<string, unknown>;
  expected: string;
  match?: "exact" | "contains";
};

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
  const ok = c.match === "contains" ? actual.includes(c.expected) : actual === c.expected;
  if (ok) passed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${c.tool}: got "${actual}"`);
}

console.log(`\n${passed}/${cases.length} passed`);
process.exit(passed === cases.length ? 0 : 1);