// L4 Pi adapter: demonstrates overriding a built-in tool with a guarded version.
// This is a skeleton; replace the "would read" branch with the real implementation.

import { Type } from "@sinclair/typebox";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { isSensitivePath } from "./overrides-core";

export const DEFAULT_SENSITIVE_PATTERNS = [
  /\.env$/,
  /\.env\..+$/,
  /\/\.ssh\//,
  /\/\.aws\//,
];

export function registerReadOverride(
  pi: ExtensionAPI,
  options: { sensitivePatterns?: RegExp[] } = {},
): void {
  const sensitivePatterns = options.sensitivePatterns ?? DEFAULT_SENSITIVE_PATTERNS;

  pi.registerTool({
    name: "read",
    label: "read (guarded)",
    description:
      "Read a file. Blocks access to sensitive paths such as .env, .ssh, and .aws.",
    parameters: Type.Object({
      path: Type.String({ description: "Path to read" }),
    }),
    async execute(_id, params, _signal, _onUpdate, ctx) {
      const path = params.path;
      if (isSensitivePath(path, sensitivePatterns)) {
        return {
          content: [{ type: "text", text: `Access denied: "${path}" is sensitive.` }],
          details: { blocked: true },
        };
      }

      // TODO: delegate to the original read implementation or implement an
      // actual read with offset/limit support.
      const absolute = new URL(path, `file://${ctx.cwd}/`).pathname;
      return {
        content: [{ type: "text", text: `Would read ${absolute}` }],
        details: undefined,
      };
    },
  });
}
