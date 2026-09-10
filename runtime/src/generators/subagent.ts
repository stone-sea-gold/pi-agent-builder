import type { CapabilityGenerator } from "../generator/types.js";
import { loadTemplateFiles } from "./template-loader.js";

const FILES = [
  "extensions/subagent.ts",
  "extensions/subagent-core.ts",
  "agents/README.md",
  "agents/_example.md",
];

export const subagentGenerator: CapabilityGenerator = {
  id: "capability.subagent",
  name: "Subagent Generator",
  version: "0.1.0",
  generate() {
    return loadTemplateFiles("subagent", FILES);
  },
};
