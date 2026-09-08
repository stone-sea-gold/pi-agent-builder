// Pure L4 tool-override helpers.

export function isSensitivePath(path: string, patterns: RegExp[]): boolean {
  return patterns.some((re) => re.test(path));
}

export function truncateText(text: string, maxBytes: number): string {
  const bytes = Buffer.byteLength(text, "utf-8");
  if (bytes <= maxBytes) return text;
  return `${text.slice(0, maxBytes)}\n\n[Output truncated at ${maxBytes} bytes]`;
}
