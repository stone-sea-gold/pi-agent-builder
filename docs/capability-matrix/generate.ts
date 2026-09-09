// Generates docs/capability-matrix.md from docs/capability-matrix/capabilities.yaml
//
// Usage: npm run generate:capability-matrix

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import type {
  Capability,
  CapabilityCategory,
  CapabilityMatrix,
} from "./capabilities.types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

// Use the yaml package that ships as a dependency of @earendil-works/pi-coding-agent.
// This avoids adding a top-level dependency until the matrix tooling is promoted.
const yaml = require("../../node_modules/@earendil-works/pi-coding-agent/node_modules/yaml") as {
  parse(text: string): unknown;
};

const YAML_PATH = join(__dirname, "capabilities.yaml");
const OUTPUT_PATH = join(__dirname, "..", "capability-matrix.md");

const STATUS_LABEL: Record<string, string> = {
  done: "✅ 完成",
  partial: "🟡 部分完成",
  skeleton: "🧩 骨架",
  "not-started": "⬜ 未开始",
  planned: "🔜 规划中",
};

const PI_LABEL: Record<string, string> = {
  native: "Pi 原生",
  "official-example": "Pi 官方示例",
  "third-party": "第三方/扩展",
  custom: "自研",
  none: "无",
};

const PRIORITY_ORDER = ["P0", "P1", "P2", "P3"];

function parseMatrix(): CapabilityMatrix {
  const raw = yaml.parse(readFileSync(YAML_PATH, "utf-8"));
  const matrix = raw as CapabilityMatrix;

  if (!Array.isArray(matrix.categories) || !Array.isArray(matrix.capabilities)) {
    throw new Error("capabilities.yaml must contain categories and capabilities arrays");
  }
  return matrix;
}

function statusCount(capabilities: Capability[]) {
  const counts: Record<string, number> = {};
  for (const c of capabilities) {
    counts[c.currentStatus] = (counts[c.currentStatus] ?? 0) + 1;
  }
  return counts;
}

function capabilityRow(c: Capability): string {
  const modulePath = c.modulePath ? `\`${c.modulePath}\`` : "—";
  const deps = c.dependencies?.length ? c.dependencies.join(", ") : "—";
  const criteria = c.acceptanceCriteria?.length
    ? c.acceptanceCriteria.map((x) => `- ${x}`).join("<br>")
    : "—";
  return [
    `| \`${c.id}\` | **${c.name}** | ${c.description} | ${PI_LABEL[c.piSupport] ?? c.piSupport} | ${STATUS_LABEL[c.currentStatus] ?? c.currentStatus} | ${modulePath} | ${deps} | ${c.priority} | ${c.benchmark} | ${criteria} |`,
  ].join("\n");
}

function buildMarkdown(matrix: CapabilityMatrix): string {
  const lines: string[] = [];
  const categories = matrix.categories;
  const capabilities = matrix.capabilities;
  const counts = statusCount(capabilities);

  lines.push("# 常见 Agent 功能能力矩阵", "");
  lines.push(
    "> 本文档由 `docs/capability-matrix/capabilities.yaml` 自动生成。",
    "",
    "> 用途：内部工程路线图，跟踪每个常见 agent 功能的当前状态、Pi 底层支持、实现模块、优先级与验收标准。",
    "",
    "## 总览",
    "",
    `- 能力域：${categories.length}`,
    `- 子能力：${capabilities.length}`,
    "",
    "| 状态 | 数量 |",
    "|---|---|",
  );

  for (const status of ["done", "partial", "skeleton", "not-started", "planned"]) {
    lines.push(`| ${STATUS_LABEL[status]} | ${counts[status] ?? 0} |`);
  }

  lines.push("", "## 能力详情", "");

  for (const category of categories) {
    const items = capabilities
      .filter((c) => c.category === category.id)
      .sort((a, b) => {
        const p = PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority);
        return p !== 0 ? p : a.id.localeCompare(b.id);
      });

    lines.push(`### ${category.name}`, "", category.description, "");
    if (items.length === 0) {
      lines.push("_暂无子能力。_", "");
      continue;
    }
    lines.push(
      "| ID | 能力 | 说明 | Pi 支持 | 状态 | 模块路径 | 依赖 | 优先级 | Benchmark | 验收标准 |",
      "|---|---|---|---|---|---|---|---|---|---|",
    );
    for (const item of items) lines.push(capabilityRow(item));
    lines.push("");
  }

  return lines.join("\n");
}

function main() {
  const matrix = parseMatrix();
  const md = buildMarkdown(matrix);
  writeFileSync(OUTPUT_PATH, md, "utf-8");
  console.log(`Generated ${OUTPUT_PATH} (${matrix.capabilities.length} capabilities)`);
}

main();
