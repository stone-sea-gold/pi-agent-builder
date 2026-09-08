# tool-override-agent
- 目标：做一个带内置工具覆写的 agent，阻止读取敏感文件。
- 输入：用户要求 agent 读取文件。
- 输出：读取 `.env`、`.ssh`、`.aws` 等敏感路径时被阻止；普通路径可读。
- 能力层：L4（工具覆写）。
- 参考：`references/capabilities/L4-events-interception.md`、`templates/extensions/overrides.ts`。
- 成功标准（eval）：
  - `isSensitivePath(".env", patterns)` 返回 true；
  - `isSensitivePath("src/index.ts", patterns)` 返回 false；
  - 覆写后的 `read` 工具对敏感路径返回拒绝信息。
