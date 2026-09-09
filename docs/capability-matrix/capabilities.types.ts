// TypeScript types for the capability matrix.
// The YAML source (capabilities.yaml) is the single source of truth.

export type PiSupport =
  | "native"
  | "official-example"
  | "third-party"
  | "custom"
  | "none";

export type CurrentStatus =
  | "done"
  | "partial"
  | "skeleton"
  | "not-started"
  | "planned";

export type Priority = "P0" | "P1" | "P2" | "P3";

export type BenchmarkStatus = "none" | "defined" | "passing";

export interface CapabilityCategory {
  id: string;
  name: string;
  description: string;
}

export interface Capability {
  id: string;
  category: string;
  name: string;
  description: string;
  piSupport: PiSupport;
  currentStatus: CurrentStatus;
  modulePath?: string;
  dependencies?: string[];
  priority: Priority;
  benchmark: BenchmarkStatus;
  acceptanceCriteria?: string[];
}

export interface CapabilityMatrix {
  categories: CapabilityCategory[];
  capabilities: Capability[];
}
