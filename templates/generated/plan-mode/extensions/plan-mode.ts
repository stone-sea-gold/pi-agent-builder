import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import {
  extractTodoItems,
  isSafeCommand,
  markCompletedSteps,
  type TodoItem,
} from "./plan-mode-core";

const PLAN_BLOCKED_TOOLS = new Set<string>(["write", "edit"]);

export interface PlanModeOptions {
  disabledTools?: string[];
  commandName?: string;
}

function messageText(message: unknown): string {
  const content = (message as { content?: unknown } | undefined)?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .filter(
        (part): part is { type: string; text: string } =>
          typeof part === "object" &&
          part !== null &&
          (part as { type?: unknown }).type === "text" &&
          typeof (part as { text?: unknown }).text === "string",
      )
      .map((part) => part.text)
      .join("\n");
  }
  return "";
}

export function registerPlanMode(
  pi: ExtensionAPI,
  options: PlanModeOptions = {},
): void {
  const disabledTools = new Set(
    options.disabledTools ?? [...PLAN_BLOCKED_TOOLS],
  );
  const commandName = options.commandName ?? "plan";

  let enabled = false;
  let todos: TodoItem[] = [];
  let toolsBeforePlanMode: string[] | undefined;

  const enterPlanMode = () => {
    if (toolsBeforePlanMode === undefined) {
      toolsBeforePlanMode = pi.getActiveTools();
    }
    pi.setActiveTools(
      toolsBeforePlanMode.filter((name) => !disabledTools.has(name)),
    );
  };

  const leavePlanMode = () => {
    if (toolsBeforePlanMode !== undefined) {
      pi.setActiveTools(toolsBeforePlanMode);
    }
    toolsBeforePlanMode = undefined;
  };

  pi.registerCommand(commandName, {
    description: "Toggle plan mode (read-only exploration)",
    handler: async (_args, ctx) => {
      enabled = !enabled;
      if (enabled) {
        enterPlanMode();
        if (ctx.hasUI) {
          ctx.ui.notify("Plan mode enabled (read-only)", "info");
        }
      } else {
        leavePlanMode();
        if (ctx.hasUI) {
          ctx.ui.notify("Plan mode disabled (full access)", "info");
        }
      }
    },
  });

  pi.registerCommand("todos", {
    description: "Show current plan progress",
    handler: async (_args, ctx) => {
      const text = todos.length
        ? todos
            .map(
              (item) =>
                `${item.completed ? "[x]" : "[ ]"} ${item.step}. ${item.text}`,
            )
            .join("\n")
        : "(no plan steps yet)";
      if (ctx.hasUI) {
        ctx.ui.notify(text, "info");
      }
    },
  });

  pi.on("tool_call", async (event) => {
    if (!enabled) return undefined;

    if (disabledTools.has(event.toolName)) {
      return {
        block: true,
        reason: "Tool disabled in plan mode",
      };
    }

    if (event.toolName === "bash") {
      const command = String(
        (event.input as Record<string, unknown>).command ?? "",
      );
      if (!isSafeCommand(command)) {
        return {
          block: true,
          reason: `Plan mode: command blocked (not allowlisted): ${command}`,
        };
      }
    }

    return undefined;
  });

  pi.on("message_end", async (event) => {
    const text = messageText(event.message);
    if (!text) return undefined;

    const extracted = extractTodoItems(text);
    if (extracted.length > 0) {
      todos = extracted;
    }

    if (todos.length > 0) {
      markCompletedSteps(text, todos);
    }

    return undefined;
  });
}
