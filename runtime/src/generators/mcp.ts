import type { CapabilityGenerator } from "../generator/types.js";
import { loadTemplateFiles } from "./template-loader.js";

const FILES = [
  "extensions/mcp.ts",
  "extensions/mcp-core.ts",
  "mcp.example.json",
];

export const mcpGenerator: CapabilityGenerator = {
  id: "capability.mcp",
  name: "MCP Generator",
  version: "0.1.0",
  generate() {
    return loadTemplateFiles("mcp", FILES);
  },
};
