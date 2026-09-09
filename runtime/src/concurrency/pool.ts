// Concurrency pool for running multiple isolated agents without interference.
// Provides a bounded queue, per-task timeout, and failure isolation.

export interface InstancePoolOptions {
  maxParallel: number;
  timeoutMs?: number;
}

export class InstancePool {
  private readonly maxParallel: number;
  private readonly timeoutMs: number;
  private active = 0;
  private readonly queue: Array<() => void> = [];

  constructor(options: InstancePoolOptions) {
    if (options.maxParallel < 1) {
      throw new Error("maxParallel must be >= 1");
    }
    this.maxParallel = options.maxParallel;
    this.timeoutMs = options.timeoutMs ?? 0;
  }

  get activeCount(): number {
    return this.active;
  }

  get queuedCount(): number {
    return this.queue.length;
  }

  async run<T>(task: (signal: AbortSignal) => Promise<T>): Promise<T> {
    await this.acquireSlot();

    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (this.timeoutMs > 0) {
      timer = setTimeout(() => controller.abort(), this.timeoutMs);
    }

    try {
      return await task(controller.signal);
    } finally {
      if (timer) clearTimeout(timer);
      this.releaseSlot();
    }
  }

  async runAll<T>(tasks: Array<(signal: AbortSignal) => Promise<T>>): Promise<T[]> {
    return Promise.all(tasks.map((task) => this.run(task)));
  }

  private acquireSlot(): Promise<void> {
    if (this.active < this.maxParallel) {
      this.active++;
      return Promise.resolve();
    }

    return new Promise<void>((resolve) => {
      this.queue.push(() => {
        this.active++;
        resolve();
      });
    });
  }

  private releaseSlot(): void {
    this.active--;
    const next = this.queue.shift();
    if (next) next();
  }
}
