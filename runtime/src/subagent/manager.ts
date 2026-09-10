import type { AgentInstance, AgentInstanceConfig, IsolationBackend } from "./types.js";

export class IsolationManager {
  private readonly backends = new Map<string, IsolationBackend>();

  registerBackend(backend: IsolationBackend): void {
    if (this.backends.has(backend.id)) {
      throw new Error(`Backend already registered: ${backend.id}`);
    }
    this.backends.set(backend.id, backend);
  }

  getBackend(id: string): IsolationBackend | undefined {
    return this.backends.get(id);
  }

  listBackends(): IsolationBackend[] {
    return [...this.backends.values()];
  }

  async createInstance(backendId: string, config: AgentInstanceConfig): Promise<AgentInstance> {
    const backend = this.backends.get(backendId);
    if (!backend) throw new Error(`Unknown backend: ${backendId}`);
    return backend.createInstance({ ...config, backendId });
  }

  async destroyInstance(instance: AgentInstance): Promise<void> {
    const backend = this.backends.get(instance.backendId);
    if (!backend) throw new Error(`No backend found for instance: ${instance.backendId}`);
    return backend.destroyInstance(instance);
  }
}
