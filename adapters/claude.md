# Claude Code 适配

本文件是 `pi-agent-builder` 的 Claude Code 入口。

- 推荐直接使用 `SKILL.md`，它包含 Claude Code Skill frontmatter；
- 核心协议见 `PROTOCOL.md`；
- 生成时请阅读 `references/` 和 `templates/`。

使用方式：

```bash
# 将项目安装为 Claude Code skill
node scripts/install-skill.mjs --to ~/.claude/skills/
```

然后在 Claude Code 中唤起 `pi-agent-builder`。
