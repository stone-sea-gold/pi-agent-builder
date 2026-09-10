# Skill capability integration

宿主 agent 在生成物中启用 Skill 时：

1. 复制 `skills/` 目录到生成物根目录；
2. 读取 `package.fragment.json`；
3. 把 `pi.skills` 合并进生成物 `package.json`；
4. 不要生成 `list_skills`、`read_skill`、`use_skill`、`create_skill` 等自定义工具；
5. 在 `USER_MANUAL.md` 中加入 `/skill:<name>` 的说明。

合并示例：

```json
{
  "pi": {
    "extensions": ["./extensions/agent.ts"],
    "skills": ["./skills"]
  }
}
```
