# sandbox-agent
- 目标：做一个带沙箱配置能力的 agent。
- 输入：用户查看沙箱状态或要求执行命令。
- 输出：能显示沙箱配置状态；不支持平台时优雅降级。
- 能力层：L5（Sandbox）。
- 参考：`references/capabilities/L5-advanced.md`、`templates/extensions/sandbox.ts`。
- 成功标准（eval）：
  - `normalizeSandboxConfig({ enabled: true })` 的 `enabled` 为 true；
  - 默认配置 `enabled` 为 false；
  - `/sandbox` 命令可注册。
