// Pure L4 input/output interception helpers.

export function maskSecrets(text: string, patterns: RegExp[] = [/sk-[A-Za-z0-9]+/g]): string {
  return patterns.reduce((result, re) => result.replace(re, "***"), text);
}

export function truncateOutput(text: string, maxBytes: number): string {
  const bytes = Buffer.byteLength(text, "utf-8");
  if (bytes <= maxBytes) return text;
  return `${text.slice(0, maxBytes)}\n\n[Output truncated at ${maxBytes} bytes]`;
}
