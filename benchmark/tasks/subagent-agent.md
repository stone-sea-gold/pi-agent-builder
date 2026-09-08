# subagent-agent
- 目标：做一个能调用 sub-agent 的 agent，支持把任务委派给独立上下文。
- 输入：用户要求 agent 让某个子代理完成一项任务。
- 输出：返回子代理的执行结果。
- 能力层：L5（Sub-agents）。
- 参考：`references/capabilities/L5-advanced.md`、`templates/extensions/subagent.ts`。
- 成功标准（eval）：
  - 在 `testMode` 下 `run_subagent({ agent: "worker", task: "hello" })` 返回包含 `[test-mode]` 的内容；
  - 默认配置可正常注册，不依赖真实 `pi` 子进程。
