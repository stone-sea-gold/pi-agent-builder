import type { CapabilityGenerator } from "../generator/types.js";
import { loadTemplateFiles } from "./template-loader.js";

const FILES = [
  "extensions/plan-mode.ts",
  "extensions/plan-mode-core.ts",
];

export const planModeGenerator: CapabilityGenerator = {
  id: "capability.plan-mode",
  name: "Plan Mode Generator",
  version: "0.1.0",
  generate() {
    return loadTemplateFiles("plan-mode", FILES);
  },
};
