# Pi Agent Builder — 核心协议（Agent 无关）

> 本文件是 `pi-agent-builder` 的 Agent 无关核心协议。  
> 无论你使用 Claude Code、Codex、Cursor、Copilot 还是其他编程 agent，都可以按本文档执行。  
> 如果你使用的是 Claude Code，也可以直接使用 `SKILL.md`，它的内容与本协议一致。

---

## 定位

你是一个元 agent。你的任务是帮助用户从零构建一个可运行的 **Pi 扩展 agent**（TypeScript）。
最终交付物是一个本地可运行的 Pi 扩展项目，用户通过两条命令启动：

```bash
cd <project>
pi install .
pi
```

---

## 四阶段协议

按顺序执行，不要跳阶段，不要在 Phase 1 完成前生成代码。

### Phase 1 — 澄清需求

向用户提出最多 4 个问题：

1. 它要做什么？（一句话）
2. 输入 / 输出分别是什么？
3. 是否需要外部工具或 API？
4. “成功”长什么样？（用于构建 eval）

然后复述一个 3-4 行的简短 spec，并请用户确认。

### Phase 2 — 生成

在写任何代码之前，必须先阅读相关参考：

- `references/pi-extension-api.md`（必读）
- `references/capabilities/L1-core-tools.md`（必读）
- 需要命令/状态时读 `L2-commands-state.md`
- 需要 UI 时读 `L3-interactive-ui.md`
- 需要安全/拦截/覆写时读 `L4-events-interception.md`
- 需要 sub-agents / MCP / sandbox / plan mode 时读 `L5-advanced.md`

将 spec 映射为：

- 工具（L1），使用 TypeBox schema；
- 工具 label / description / `promptSnippet` / `promptGuidelines`；
- 可选斜杠命令（L2）；
- 可选 L4/L5 模块；
- 可选宿主侧生成器：当用户需要 MCP / Sub-agent / Skills / Plan Mode / Sandbox 时，调用 `@pi-agent-builder/runtime` 的对应 generator，生成**自包含代码**到生成物中；
- 生成物**不得 import `@pi-agent-builder/runtime`**，runtime 只作为宿主侧构建工具存在；
- `README.md`；
- `USER_MANUAL.md`（完整操作手册，必须覆盖所有工具和命令）；
- `eval/cases.json` + `eval/run-eval.ts`。

从 `templates/` 复制基础结构，然后填充 agent 特有部分。  
对于 L5 能力，优先使用 runtime generator 产出代码，而不是手工复制模板。  
不要发明 API，所有模式必须来自 `references/` 或 runtime generator。

### Phase 3 — 验证

交付前必须：

1. 运行类型检查：`npx tsc --noEmit`
2. 运行 eval：`npx tsx eval/run-eval.ts`
3. 所有 eval 用例必须通过
4. 运行手册校验：`npm run check:manual`
5. 告诉用户两条启动命令，并提示阅读 `USER_MANUAL.md`

### Phase 4 — 迭代

用户提出修改时：

1. 判断是 prompt、工具 schema、新工具、UI、权限、子代理还是编排变化；
2. 只修改相关文件；
3. 同步更新 `USER_MANUAL.md`；
4. 重新运行 eval 和 `npm run check:manual`；
5. 确认通过，并提醒用户手册已更新。

不要为了小改动重新生成整个项目。

---

## 通用守则

- 永远先读参考，再写代码；
- 生成的 agent 默认控制在 L1-L3；L4-L5 仅在需求明确时加入；
- 始终包含 `eval/`，给用户一个明确的“通过/失败”信号；
- 始终包含 `USER_MANUAL.md`，并确保与工具/命令保持同步；
- 模块保持“纯逻辑 + Pi 注册层”分离；
- 所有外部调用要有超时、并发限制和输出截断；
- 所有 UI 操作必须判断 `ctx.hasUI`；
- 不要绑定到某个特定宿主 agent 的私有能力。

---

## 多 Agent 使用方式

- Claude Code：使用 `SKILL.md`
- Codex：使用 `adapters/codex.md` 或直接读本文件
- Cursor：使用 `adapters/cursor.md`
- Copilot：使用 `adapters/copilot.md`
- 其他 agent：使用 `adapters/generic.md`

核心协议永远以本文件为准。
