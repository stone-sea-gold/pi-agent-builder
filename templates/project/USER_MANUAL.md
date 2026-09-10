# {{AGENT_NAME}} 使用手册

> 本手册由 pi-agent-builder 自动生成并维护。  
> 每次工具、命令或行为发生变化时，请同步更新本文件，并运行 `npm run check:manual` 验证。

---

## 1. 简介

{{AGENT_DESCRIPTION}}

本 agent 是基于 Pi 扩展机制运行的定制化 agent。  
你可以通过自然语言与它对话，也可以使用斜杠命令完成特定操作。

---

## 2. 快速开始

### 2.1 安装

```bash
cd {{PROJECT_DIR}}
pi install .
```

### 2.2 启动

```bash
pi
```

### 2.3 退出

在 Pi 对话界面中输入 `/exit` 或使用退出快捷键。

### 2.4 查看帮助

输入：

```bash
/help
```

即可查看本手册的阅读提示和当前可用能力。

---

## 3. 功能介绍

{{FEATURES_OVERVIEW}}

本 agent 主要支持以下能力：

- {{FEATURE_1}}
- {{FEATURE_2}}
- {{FEATURE_3}}

---

## 4. 工具说明

以下工具可以由 agent 在对话中自动调用，你也可以通过自然语言要求 agent 使用它们。

### 4.1 echo

- **作用**：将输入内容原样返回，用于测试或确认消息。
- **参数**：
  - `message`：要回显的消息文本。
- **示例**：

```text
用户：请 echo "你好"
agent：你好
```

---

## 5. 命令说明

以下斜杠命令可以直接在 Pi 对话中输入。

### 5.1 /hello

- **作用**：向用户发送问候，确认 agent 已正常运行。
- **用法**：

```text
/hello
```

- **示例输出**：

```text
Hello from your agent! 👋
```

### 5.2 /help

- **作用**：提示用户阅读 `USER_MANUAL.md`，并列出主要可用工具和命令。
- **用法**：

```text
/help
```

- **示例输出**：

```text
请阅读 USER_MANUAL.md 获取完整使用说明。

可用工具：echo
可用命令：/hello, /help
```

---

## 6. 配置项说明

{{CONFIG_ITEMS}}

如果本 agent 支持配置，请在此说明配置项、默认值和修改方式。

---

## 7. 常见问题 / 故障排查

### 7.1 启动失败

- 确认已运行 `pi install .`；
- 确认当前目录包含 `package.json` 和 `extensions/`。

### 7.2 工具没有生效

- 修改 `extensions/tools.ts` 或 `extensions/agent.ts` 后，在 Pi 中执行 `/reload`；
- 确认 `USER_MANUAL.md` 已同步更新。

### 7.3 命令找不到

- 确认命令已通过 `registerCommand` 注册；
- 运行 `npm run check:manual` 检查手册是否遗漏。

---

## 8. 修改记录

### v0.1.0 - 初始版本

- 创建 agent；
- 添加 `echo` 工具；
- 添加 `/hello` 命令；
- 添加 `/help` 命令；
- 生成 `USER_MANUAL.md`。
