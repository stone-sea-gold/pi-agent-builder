# AI Agent / Harness Engineering 求职作品集设计

> 日期：2026-09-06
> 形态：VitePress 在线作品集 + PDF
> 语言：中文，技术名词保留英文
> 目标岗位：AI Agent 开发工程师 / Harness Engineering 工程师
> 暂不包含 FDE 案例

---

## 1. 目标

做一版以工程能见度为主的作品集，用于投递 AI Agent 开发与 Harness Engineering 岗位。

核心证明：

- 能设计 Agent 架构、工具编排、状态管理、RAG、多模型接入
- 能构建 Agent Harness：工具注册、事件拦截、权限门禁、Sub-agent、MCP、Sandbox、隔离运行时、评测体系
- 能做 Agent/LLM 的评测、失败归因与修复

---

## 2. 内容结构

```text
首页 / 能力定位
案例 1：pi-agent-builder —— Harness / Agent 核心案例
案例 2：btagent —— AI Agent 应用案例
案例 3：Harness Engineering 技术深潜
案例 4：Harness 评测 + Agent 失败案例分析
技能矩阵 / 教育经历 / 链接
```

---

## 3. 案例内容规划

### 案例 1：pi-agent-builder

- 四阶段协议：澄清 → 生成 → 验证 → 迭代
- Agent 无关架构：PROTOCOL / AGENTS / SKILL / adapters
- L1-L5 能力分层
- tools.ts 纯逻辑 + agent.ts 注册层解耦
- Benchmark：compileRate=1.0、evalRate=1.0、13 任务、DSH 14/14
- Runtime 插件库：MCP、Sub-agent、IsolationManager / local-process

### 案例 2：btagent

- LangGraph Agent 状态图
- 24 个工具 / 8 个能力域
- 多厂商 LLM 工厂与热切换
- ChromaDB + SQLite 双存储
- Qlib 回测 + Web UI / CLI

### 案例 3：Harness Engineering 技术深潜

- Agent Harness 分层：工具层 / 状态层 / 事件层 / 权限层 / 隔离层 / 评测层
- 工具注册与 TypeBox Schema
- 权限门禁 / 工具覆写 / Sub-agent / MCP / Sandbox
- 插件注册中心与按需激活
- 运行时隔离：local-process backend

### 案例 4：Harness 评测 + Agent 失败案例分析

- Eval Harness 设计：
  - eval/cases.json + run-eval.ts
  - 精确匹配 / contains / 多步有状态
  - compileRate / evalRate
  - 独立子代理复核
- 失败案例分析：
  - 工具误调用
  - Prompt 输出格式失效
  - 多步 Agent 中断
  - 幻觉字段 / 参数错误
- 每个案例结构：现象 → 归因 → 修复 → 验证

---

## 4. 文件结构

```text
D:\作品集\
├─ README.md
├─ portfolio.md                  # PDF 源文件
├─ portfolio.css                 # PDF 样式
├─ package.json                  # VitePress 依赖
├─ docs/
│  ├─ .vitepress/config.ts
│  ├─ index.md
│  ├─ about.md
│  ├─ skills.md
│  ├─ education.md
│  ├─ links.md
│  ├─ cases/
│  │  ├─ 01-pi-agent-builder.md
│  │  ├─ 02-btagent.md
│  │  ├─ 03-harness-deep-dive.md
│  │  └─ 04-eval-and-failures.md
│  └─ assets/
│     └─ images/
├─ scripts/
│  └─ build-pdf.ps1
└─ 制作PDF.bat
```

---

## 5. PDF 生成流程

```text
portfolio.md
  ↓ Pandoc
portfolio.html
  ↓ Chrome 无头模式
秦浩杰_作品集_Agent_Harness.pdf
```

使用脚本：

```powershell
cd D:\作品集
.\制作PDF.bat
```

---

## 6. VitePress 在线版

页面路由：

```text
/                               能力定位首页
/cases/01-pi-agent-builder
/cases/02-btagent
/cases/03-harness-deep-dive
/cases/04-eval-and-failures
/skills
/education
/links
```

推荐部署：Vercel 或 GitHub Pages。

---

## 7. 需要用户提供的素材

- pi-agent-builder 架构图、Benchmark 截图、代码片段
- btagent 架构图、UI 截图、回测结果截图、工具清单
- Agent 失败案例的真实记录（如无，可由 pi-agent-builder/btagent 中提炼典型问题）
- 个人教育经历、联系方式、GitHub 主页、期望岗位定位
- 可选：头像照片

---

## 8. 暂不做

- FDE 现场薄切片案例
- 中英双语版本
- 在线 Demo 平台搭建（如需后续再加）
- 科研 / 角色扮演实验案例