// Registry for capability generators. This is the host-side equivalent of the
// former plugin registry: it registers generator plugins and invokes them.

import type { CapabilityGenerator, GenerateContext, GeneratedFile } from "./types.js";

export class GeneratorRegistry {
  private readonly generators = new Map<string, CapabilityGenerator>();

  register(generator: CapabilityGenerator): void {
    if (this.generators.has(generator.id)) {
      throw new Error(`Generator already registered: ${generator.id}`);
    }
    this.generators.set(generator.id, generator);
  }

  get(id: string): CapabilityGenerator | undefined {
    return this.generators.get(id);
  }

  list(): CapabilityGenerator[] {
    return [...this.generators.values()];
  }

  has(id: string): boolean {
    return this.generators.has(id);
  }

  async generate(
    id: string,
    ctx: GenerateContext,
    config: unknown,
  ): Promise<GeneratedFile[]> {
    const generator = this.generators.get(id);
    if (!generator) throw new Error(`Unknown generator: ${id}`);
    const files = await generator.generate(ctx, config);
    return files;
  }
}
