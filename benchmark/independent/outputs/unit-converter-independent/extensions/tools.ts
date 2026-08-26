// Pure tool logic. Keep these functions free of Pi harness imports so
// eval/run-eval.ts can import and test them directly.
export type ToolInput = { [key: string]: unknown };
export type ToolOutput = string;

// Length units expressed in meters (the base unit).
const TO_METERS: Record<string, number> = {
  m: 1,
  km: 1000,
  cm: 0.01,
  mm: 0.001,
  mi: 1609.344,
  yd: 0.9144,
  ft: 0.3048,
  in: 0.0254,
};

export const tools: Record<string, (input: ToolInput) => Promise<ToolOutput> | ToolOutput> = {
  // Convert a length value from one unit to another. Returns the bare
  // numeric result string, e.g. convert({value: 1, from: "km", to: "m"})
  // -> "1000" and convert({value: 100, from: "cm", to: "m"}) -> "1".
  convert(input) {
    const value = Number(input.value);
    const from = String(input.from ?? "");
    const to = String(input.to ?? "");
    const fromFactor = TO_METERS[from];
    const toFactor = TO_METERS[to];
    if (!Number.isFinite(value) || fromFactor === undefined || toFactor === undefined) {
      return `error: unsupported unit (${from} -> ${to}) or invalid value`;
    }
    // Round to 12 significant digits to hide binary floating-point noise.
    const result = Number((value * (fromFactor / toFactor)).toPrecision(12));
    return String(result);
  },
};