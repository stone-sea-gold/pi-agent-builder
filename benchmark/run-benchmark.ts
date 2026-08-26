import { execSync } from "node:child_process";
import { readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUTPUTS = join(dirname(fileURLToPath(import.meta.url)), "outputs");
const tasks = readdirSync(OUTPUTS, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

type Result = {
  task: string;
  compile: "pass" | "fail";
  evalPassed: number | null;
  evalTotal: number | null;
};

const results: Result[] = [];

for (const task of tasks) {
  const dir = join(OUTPUTS, task);
  let compile: "pass" | "fail" = "fail";
  let evalPassed: number | null = null;
  let evalTotal: number | null = null;

  try {
    execSync("npx tsc --noEmit", { cwd: dir, stdio: "pipe" });
    compile = "pass";
  } catch {
    compile = "fail";
  }

  if (compile === "pass") {
    try {
      const out = execSync("npx tsx eval/run-eval.ts", {
        cwd: dir,
        stdio: "pipe",
        encoding: "utf-8",
      });
      const m = out.match(/(\d+)\/(\d+) passed/);
      if (m) { evalPassed = Number(m[1]); evalTotal = Number(m[2]); }
    } catch (e: any) {
      const m = String(e.stdout ?? "").match(/(\d+)\/(\d+) passed/);
      if (m) { evalPassed = Number(m[1]); evalTotal = Number(m[2]); }
    }
  }

  results.push({ task, compile, evalPassed, evalTotal });
}

const total = results.length;
const compileRate = total
  ? results.filter((r) => r.compile === "pass").length / total
  : 0;
const evaled = results.filter((r) => r.evalTotal !== null);
const evalRate = evaled.length
  ? evaled.reduce((s, r) => s + (r.evalPassed! / r.evalTotal!), 0) / evaled.length
  : 0;

const summary = { compileRate, evalRate, results };
writeFileSync(join(OUTPUTS, "..", "results.json"), JSON.stringify(summary, null, 2));

console.table(results);
console.log(`\nCompile pass rate: ${(compileRate * 100).toFixed(0)}%`);
console.log(`Eval pass rate: ${(evalRate * 100).toFixed(0)}%`);
