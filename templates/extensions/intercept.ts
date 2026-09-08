// L4 Pi adapter: demonstrates input/tool-result interception.

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { maskSecrets, truncateOutput } from "./intercept-core";

export interface InterceptionConfig {
  secretPatterns?: RegExp[];
  maxOutputBytes?: number;
  maskInput?: boolean;
  truncateResults?: boolean;
}

export function registerInterception(
  pi: ExtensionAPI,
  config: InterceptionConfig = {},
): void {
  const secretPatterns = config.secretPatterns ?? [/sk-[A-Za-z0-9]+/g];
  const maxOutputBytes = config.maxOutputBytes ?? 50 * 1024;

  pi.on("input", async (event) => {
    if (config.maskInput ?? true) {
      return {
        action: "transform",
        text: maskSecrets(event.text, secretPatterns),
      };
    }
    return undefined;
  });

  pi.on("tool_result", async (event) => {
    if (config.truncateResults ?? true) {
      const content = event.content.map((part) =>
        part.type === "text"
          ? { ...part, text: truncateOutput(part.text, maxOutputBytes) }
          : part,
      );
      return { content };
    }
    return undefined;
  });
}
