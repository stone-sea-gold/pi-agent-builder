// Pure helpers for lifecycle/event handling.

export interface SessionStartLike {
  type: "session_start";
  reason: "startup" | "reload" | "new" | "resume" | "fork";
}

export function shouldResetState(event: SessionStartLike): boolean {
  return event.reason === "new" || event.reason === "startup";
}
