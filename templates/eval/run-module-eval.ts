// Deterministic eval for L4/L5 pure core modules.
// Run with: npx tsx templates/eval/run-module-eval.ts

import {
  isBlockedCommand,
  needsConfirmation,
  type PermissionGateConfig,
} from "../extensions/safety-core";
import { isSensitivePath } from "../extensions/overrides-core";
import { maskSecrets } from "../extensions/intercept-core";
import { normalizeSubAgentConfig } from "../extensions/subagent-core";
import { normalizeMCPConfig } from "../extensions/mcp-core";
import { normalizeSandboxConfig } from "../extensions/sandbox-core";
import {
  isBashCommandAllowed,
  isToolDisabled,
} from "../extensions/plan-mode-core";

const permissionConfig: PermissionGateConfig = {
  blockPatterns: [/rm -rf/],
  confirmPatterns: [/git push/],
  blockReason: "blocked",
};

type Test = { name: string; fn: () => boolean };

const tests: Test[] = [
  {
    name: "permission: blocks rm -rf",
    fn: () =>
      isBlockedCommand(
        { toolName: "bash", input: { command: "rm -rf /tmp/x" } },
        permissionConfig,
      ),
  },
  {
    name: "permission: confirms git push",
    fn: () =>
      needsConfirmation(
        { toolName: "bash", input: { command: "git push" } },
        permissionConfig,
      ),
  },
  {
    name: "permission: allows ls",
    fn: () =>
      !isBlockedCommand(
        { toolName: "bash", input: { command: "ls" } },
        permissionConfig,
      ),
  },
  {
    name: "override: blocks .env",
    fn: () => isSensitivePath(".env", [/\.env$/]),
  },
  {
    name: "override: allows src/index.ts",
    fn: () => !isSensitivePath("src/index.ts", [/\.env$/]),
  },
  {
    name: "intercept: masks secrets",
    fn: () => !maskSecrets("sk-123456").includes("sk-123456"),
  },
  {
    name: "subagent: normalizes testMode",
    fn: () => normalizeSubAgentConfig({ testMode: true }).testMode === true,
  },
  {
    name: "mcp: normalizes empty servers",
    fn: () => normalizeMCPConfig({ servers: [] }).servers.length === 0,
  },
  {
    name: "sandbox: defaults disabled",
    fn: () => normalizeSandboxConfig({}).enabled === false,
  },
  {
    name: "plan-mode: write disabled",
    fn: () => isToolDisabled("write", new Set(["write"])),
  },
  {
    name: "plan-mode: cat allowed",
    fn: () => isBashCommandAllowed("cat a.txt", new Set(["cat"])),
  },
  {
    name: "plan-mode: rm blocked",
    fn: () => !isBashCommandAllowed("rm -rf /tmp/x", new Set(["cat"])),
  },
];

let passed = 0;
for (const t of tests) {
  const ok = t.fn();
  if (ok) passed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${t.name}`);
}

console.log(`\n${passed}/${tests.length} passed`);
process.exit(passed === tests.length ? 0 : 1);
