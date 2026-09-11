import { execSync } from "node:child_process";
import {
  existsSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const TASKS = join(HERE, "tasks");
const OUTPUTS = join(HERE, "outputs");
const RESULTS = join(HERE, "results.json");

interface TaskResult {
  task: string;
  outputPresent: boolean;
  compile: "pass" | "fail" | "missing";
  evalPassed: number | null;
  evalTotal: number | null;
  manual: "pass" | "fail" | "missing";
}

function run(command: string, cwd: string): { ok: boolean; stdout: string } {
  try {
    const stdout = execSync(command, {
      cwd,
      stdio: "pipe",
      encoding: "utf-8",
    });
    return { ok: true, stdout };
  } catch (error: any) {
    return {
      ok: false,
      stdout: String(error?.stdout ?? "") + String(error?.stderr ?? ""),
    };
  }
}

const taskNames = readdirSync(TASKS)
  .filter((entry) => entry.endsWith(".md"))
  .map((entry) => entry.replace(/\.md$/, ""))
  .sort();

if (taskNames.length === 0) {
  console.error("No benchmark tasks found.");
  process.exit(1);
}

const results: TaskResult[] = [];

for (const task of taskNames) {
  const dir = join(OUTPUTS, task);
  if (!existsSync(dir)) {
    results.push({
      task,
      outputPresent: false,
      compile: "missing",
      evalPassed: null,
      evalTotal: null,
      manual: "missing",
    });
    continue;
  }

  const compile = run("npx tsc --noEmit", dir);
  const evalRun = run("npx tsx eval/run-eval.ts", dir);
  const manualRun = run("npm run check:manual", dir);

  const match = evalRun.stdout.match(/(\d+)\/(\d+) passed/);
  results.push({
    task,
    outputPresent: true,
    compile: compile.ok ? "pass" : "fail",
    evalPassed: match ? Number(match[1]) : null,
    evalTotal: match ? Number(match[2]) : null,
    manual: manualRun.ok ? "pass" : "fail",
  });
}

const total = results.length;
const outputsPresent = results.filter((result) => result.outputPresent).length;
const compilePassed = results.filter((result) => result.compile === "pass").length;
const manualPassed = results.filter((result) => result.manual === "pass").length;
const evalResults = results.filter(
  (result) => result.evalPassed !== null && result.evalTotal !== null,
);
const evalRate = evalResults.length
  ? evalResults.reduce(
      (sum, result) => sum + result.evalPassed! / result.evalTotal!,
      0,
    ) / evalResults.length
  : 0;

const piVersion = (() => {
  try {
    return execSync("pi --version", { encoding: "utf-8" }).trim();
  } catch {
    return "unknown";
  }
})();

const commit = (() => {
  try {
    return execSync("git rev-parse --short HEAD", { encoding: "utf-8" }).trim();
  } catch {
    return "unknown";
  }
})();

const summary = {
  generatedAt: new Date().toISOString(),
  commit,
  piVersion,
  taskCount: total,
  outputsPresent,
  compilePassRate: total ? compilePassed / total : 0,
  manualPassRate: total ? manualPassed / total : 0,
  evalRate,
  results,
};

writeFileSync(RESULTS, JSON.stringify(summary, null, 2));
console.table(results);
console.log(`\nTask coverage: ${outputsPresent}/${total}`);
console.log(`Compile pass rate: ${(summary.compilePassRate * 100).toFixed(0)}%`);
console.log(`Manual pass rate: ${(summary.manualPassRate * 100).toFixed(0)}%`);
console.log(`Eval pass rate: ${(summary.evalRate * 100).toFixed(0)}%`);
process.exit(
  outputsPresent === total &&
    compilePassed === total &&
    manualPassed === total &&
    evalRate === 1
    ? 0
    : 1,
);
