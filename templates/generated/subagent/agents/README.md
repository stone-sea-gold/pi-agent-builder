# Subagents

本目录用于定义当前 agent 可以委派的 subagent。

## 目录结构

```text
agents/
├── README.md
└── worker.md
```

每个 `.md` 文件定义一个 subagent。

## 文件格式

```markdown
---
name: worker
description: General-purpose subagent with isolated context
tools: read, grep, find, ls, bash
provider: deepseek
model: deepseek-v4-flash
---

你是一个 worker agent，负责独立完成委派任务。

完成后输出：

## Completed
完成了什么。

## Files Changed
- `path/to/file` - 修改内容

## Notes
需要主 agent 知道的信息。
```

## 字段说明

- `name`：必填，subagent 名称，用于 `run_subagent({ agent: "worker", ... })`
- `description`：必填，一句话说明
- `tools`：可选，逗号分隔；为空时使用 Pi 默认工具
- `provider`：可选，例如 `deepseek`；当模型 ID 跨 provider 歧义时必须填写
- `model`：可选，例如 `deepseek-v4-flash`；为空时使用当前 Pi 默认模型
- frontmatter 之后的正文：作为 subagent 的 system prompt

## 安全提示

`agents/*.md` 是项目内可执行提示词，可以指示模型读文件、执行 bash、修改代码。
只在自己信任的项目中使用，不要从未知仓库直接运行。
