// Pure tool logic. Keep these functions free of Pi harness imports so
// eval/run-eval.ts can import and test them directly.
export type ToolInput = { [key: string]: unknown };
export type ToolOutput = string;

// Module-level state: the todo list. Reset on `session_start` (see
// extensions/agent.ts) and before every eval case (see eval/run-eval.ts)
// so each conversation / scenario starts with a clean slate.
const todos: string[] = [];

// Reset the todo list when a new session begins.
export function resetTodos(): void {
  todos.length = 0;
}

export const tools: Record<string, (input: ToolInput) => Promise<ToolOutput> | ToolOutput> = {
  // Add a todo item to the list.
  add_todo(input) {
    const text = String(input.text ?? "").trim();
    if (!text) return "Error: text is required";
    todos.push(text);
    return `Added: ${text}`;
  },
  // List all todo items, one per line.
  list_todos() {
    return todos.length ? todos.join("\n") : "(empty)";
  },
};