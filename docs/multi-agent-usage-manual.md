# 多 Agent 接入操作手册（Codex / DSH / 其他编程 Agent）

> 本项目核心协议已 Agent 中立化。  
> 任何能阅读 Markdown 并执行命令的 agent，都可以按 `PROTOCOL.md` 接入本项目。

---

## 1. 通用接入原理

无论使用哪个 agent，核心都是：

1. 让 agent 能访问：
   - `PROTOCOL.md`
   - `references/`
   - `templates/`
2. 要求 agent 按四阶段协议执行：
   - 澄清需求
   - 生成 Pi 扩展项目
   - 运行 `npx tsc --noEmit`
   - 运行 `npx tsx eval/run-eval.ts`
3. 让 agent 把生成物输出到 `benchmark/outputs/<name>/`

---

## 2. Codex 接入方法

### 2.1 推荐方式：使用项目根目录的 AGENTS.md

Codex 会读取项目上下文中的 `AGENTS.md`。  
本仓库已经提供：

```text
AGENTS.md
```

所以进入仓库后，Codex 应该能自动获得基础指引。

### 2.2 让 Codex 生成 agent

在 Codex 中发起：

```text
请阅读 PROTOCOL.md，按照四阶段协议帮我生成一个计算器 agent，输出到 benchmark/outputs/calculator-codex-test/。
生成后必须运行 npx tsc --noEmit 和 npx tsx eval/run-eval.ts。
```

Codex 会：

1. 读取 `PROTOCOL.md`；
2. 读取 `references/` 和 `templates/`；
3. 生成项目；
4. 执行验证命令。

### 2.3 Codex 常用验证命令

```bash
cd benchmark/outputs/calculator-codex-test
npx tsc --noEmit
npx tsx eval/run-eval.ts
```

### 2.4 Codex 注意事项

- Codex 可能不会自动加载 `SKILL.md`，所以应显式指向 `PROTOCOL.md`；
- 如果 Codex 不识别 `AGENTS.md`，可以直接在对话中粘贴或引用：
  ```text
  请先读取 PROTOCOL.md，并严格按其中的流程执行。
  ```
- Codex 适合在终端/IDE 中运行，应确保当前工作目录是本仓库根目录。

---

## 3. DSH 接入方法

### 3.1 如果 DSH 是终端型 Agent/Shell

DSH 只要能：

- 读取文件；
- 执行 shell 命令；
- 读写项目文件；

就可以接入。

推荐在 DSH 中显式指定协议文件：

```text
请阅读 /path/to/pi-agent-builder/PROTOCOL.md
然后按照四阶段协议生成一个 todo agent，输出到 benchmark/outputs/todo-dsh-test/。
```

### 3.2 如果 DSH 支持 skill/plugin 目录

可以将本项目复制到 DSH 的 skill 目录，例如：

```bash
cp -r PROTOCOL.md AGENTS.md SKILL.md adapters references templates benchmark/tasks <dsh-skill-dir>/pi-agent-builder/
```

然后在 DSH 中唤起：

```text
使用 pi-agent-builder 技能
```

### 3.3 DSH 验证命令

```bash
cd benchmark/outputs/todo-dsh-test
npx tsc --noEmit
npx tsx eval/run-eval.ts
```

### 3.4 DSH 注意事项

- DSH 如果没有“自动发现 skill”机制，就需要在对话中明确指定 `PROTOCOL.md` 路径；
- 如果 DSH 不支持 `AGENTS.md` 自动加载，可以使用 `adapters/generic.md` 中最小的指令模板；
- 确认 DSH 能访问 `references/` 和 `templates/`，否则无法生成正确代码。

---

## 4. 其他 Agent 通用接入

任何其他编程 agent 都可以按以下方式接入：

```text
请阅读 PROTOCOL.md，并按照其中的四阶段协议帮助我构建一个 Pi 扩展 agent。
生成时必须参考 references/ 和 templates/，不要发明 API。
生成后运行 npx tsc --noEmit 和 npx tsx eval/run-eval.ts。
```

也可以把 `adapters/generic.md` 的内容作为系统指令提供给 agent。

---

## 5. 各 Agent 接入对比

| Agent | 推荐入口 | 是否自动读取 | 建议 |
|---|---|---|---|
| Claude Code | `SKILL.md` | 是 | 安装到 `~/.claude/skills/` |
| Codex | `AGENTS.md` / `PROTOCOL.md` | 取决于版本 | 显式要求读取 `PROTOCOL.md` |
| DSH | `PROTOCOL.md` / 手动指定 | 看是否支持 skill | 对话中显式给路径 |
| 其他 | `adapters/generic.md` | 否 | 粘贴或作为系统指令 |

---

## 6. 跨 Agent 性能测试注意事项

### 6.1 使用相同任务集

为了对比不同 agent 的生成效果，应使用同一组 benchmark 任务：

```text
calculator-agent
todo-agent
permission-gate-agent
subagent-agent
```

### 6.2 指定相同输出目录规则

建议命名：

```text
benchmark/outputs/<task>-<agent>-test/
```

例如：

```text
benchmark/outputs/calculator-codex-test/
benchmark/outputs/calculator-dsh-test/
```

### 6.3 记录统一指标

每个 agent 测试后记录：

```text
Agent 名称：
任务：
首次生成是否成功：
编译是否通过：
Eval 是否通过：
迭代轮数：
生成耗时：
备注：
```

这样可以在不同 agent 之间做横向对比。

---

## 7. 快速开始模板

### Codex

```bash
cd pi-agent-builder
codex "请阅读 PROTOCOL.md，生成 calculator agent 到 benchmark/outputs/calculator-codex-test/，并运行验证。"
```

### DSH

```text
请阅读 /path/to/pi-agent-builder/PROTOCOL.md
生成 calculator agent 到 benchmark/outputs/calculator-dsh-test/
然后运行 npx tsc --noEmit 和 npx tsx eval/run-eval.ts
```

### 通用

```text
请阅读 PROTOCOL.md，按四阶段协议生成一个 Pi 扩展 agent。
输出到 benchmark/outputs/<name>/。
生成后必须通过 npx tsc --noEmit 和 npx tsx eval/run-eval.ts。
```

---

## 8. 当前限制

- L5 的 subagent / MCP / sandbox 目前是基础骨架，真实外部集成尚未完成；
- 不同 agent 对 Markdown 指令的遵循程度不同，建议在 Prompt 中强调“严格按 PROTOCOL.md 执行”；
- 如果 agent 不支持 `AGENTS.md` 自动加载，需要手动指定 `PROTOCOL.md` 路径。
