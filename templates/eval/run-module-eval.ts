// Deterministic eval for L4 core modules.
// L5 core modules are tested under templates/generated/<capability> in their phases.

import {
  isBlockedCommand,
  needsConfirmation,
  type PermissionGateConfig,
} from "../extensions/safety-core";
import { isSensitivePath } from "../extensions/overrides-core";
import { maskSecrets } from "../extensions/intercept-core";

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
];

let passed = 0;
for (const t of tests) {
  const ok = t.fn();
  if (ok) passed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${t.name}`);
}

console.log(`\n${passed}/${tests.length} passed`);
process.exit(passed === tests.length ? 0 : 1);
