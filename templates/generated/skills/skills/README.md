# Skills

本目录用于存放当前 agent 的 Skill。

## 目录结构

每个 skill 一个目录：

```text
skills/
└── my-skill/
    └── SKILL.md
```

## SKILL.md 格式

```markdown
---
name: my-skill
description: 一句话说明这个 skill 做什么、什么时候使用
---

这里写 skill 的详细指令。
```

## 使用方式

1. 把自己的 skill 目录复制到本目录下；
2. 确认目录内包含 `SKILL.md`；
3. 启动 Pi 后，Pi 会自动发现 skill；
4. 在对话中使用：

```text
/skill:my-skill
```

## 安全提示

Skill 可以指示模型执行任意操作，包括读取文件、执行 bash、调用工具。
只使用你信任的 skill，并在使用前检查 `SKILL.md` 内容。
