// Core types for the host-side executable generator library.

export interface GeneratedFile {
  path: string;
  content: string;
}

export interface GenerateContext {
  agentName: string;
  outputDir: string;
  userLanguage?: "zh" | "en";
  existingFiles?: Map<string, string>;
}

export interface CapabilityGenerator {
  id: string;
  name: string;
  version: string;
  generate(
    ctx: GenerateContext,
    config: unknown,
  ): Promise<GeneratedFile[]> | GeneratedFile[];
}
