# Pi Agent Builder — 设计文档

> 一个元 agent skill：让零代码用户通过自己常用的 agent（Claude Code 等）从零搭建出一个可运行的 Pi 扩展 agent。

## 1. 定位与目标

**一句话定位**：一个「能教学、能迭代、能交付可运行成果」的元 agent 构建器。

**目标用户**：零代码能力的非技术用户——他们不写代码、不改文件，只需在熟悉的 agent 里对话，最终拿到一个能在本地跑起来的 agent demo。

**目标（作为应聘 agent 工程师的作品）**：证明作者具备以下被招聘方最看重的三项能力：

1. 真正理解 agent 内部机制（规划、记忆、工具调用、反思、评测）；
2. 能写出工程级质量的代码（模块边界清晰、错误处理、测试）；
3. 能端到端跑通一个想法，并讲清每一步设计理由。

**核心理念**：元 agent 本身是一个 skill（骑在宿主 agent 上），它产出的东西是一个 Pi 扩展项目。零代码用户安装 skill 产物的方式（`pi install`），与 Pi 生态原生机制一致——"吃自己的狗粮"。

---

## 2. 交付物：skill 结构

用户最终安装的是一个 skill 文件夹。结构如下：

```
pi-agent-builder/                      ← skill 根目录
├── SKILL.md                           # 元 agent 运行协议：澄清 / 生成 / 迭代 / 评测
├── references/
│   ├── pi-extension-api.md            # Pi 扩展 API 总览 + 通用代码模式
│   └── capabilities/                  # 能力分级库（见 §5）
│       ├── L1-core-tools.md
│       ├── L2-commands-state.md
│       ├── L3-interactive-ui.md
│       ├── L4-events-interception.md
│       └── L5-advanced.md
├── templates/
│   ├── package.json                   # 含 "pi" manifest
│   ├── extensions/
│   │   └── agent.ts                   # 扩展骨架（default export + 工具注册）
│   ├── README.md                      # 「两条命令跑起来」的用户说明
│   └── eval/
│       ├── cases.json                 # 输入 → 期望输出 对
│       └── run-eval.ts                # 评测运行器
└── benchmark/                         # 对 skill 自身的评测（见 §6）
    ├── tasks/                         # 3-5 个固定需求描述
    │   ├── translate-agent.md
    │   ├── summarize-agent.md
    │   ├── weather-agent.md
    │   ├── todo-agent.md
    │   └── quiz-agent.md
    └── run-benchmark.ts               # 生成 → 编译 → 跑 eval → 出分
```

---

## 3. 用户旅程 / 工作流

四阶段协议，写在 `SKILL.md` 中，是「配方」的灵魂：

### 阶段 1：澄清
元 agent **不急着生成代码**，先反问 2-4 个关键问题，把模糊需求收敛成一份短 spec：

1. 它要做什么（一句话）；
2. 输入 / 输出分别是什么；
3. 需不需要调用外部工具或 API；
4. 「算成功」长什么样（用于生成评测集）。

### 阶段 2：生成
把 spec 映射成 Pi 扩展：

- 工具（用 TypeBox 定义参数、匹配输入输出）；
- 系统 prompt；
- 一个斜杠命令（可选）；
- `README.md`（如何跑、如何看它思考）；
- 最小评测集（`eval/cases.json` + `run-eval.ts`）。

### 阶段 3：运行验证
交给用户两条命令（装好 Pi 之后）：`cd <项目> && pi install . && pi`。交付前元 agent 自己先跑一遍 eval 确认能工作。

### 阶段 4：迭代
用户说「不对，我希望它 Y」，元 agent **定位**是 prompt、工具 schema、还是编排的问题 → **最小修改** → **重跑 eval** → 确认。迭代 = 最小 diff，不是全量重写。

**"零代码"的明确定义**：用户不写一行代码、不改一个文件，要做的只是复制粘贴两条命令。

---

## 4. 架构与组件

```
用户对话 ──> 宿主 agent（Claude Code）
              │  加载 SKILL.md 协议
              ▼
        元 agent 逻辑（协议驱动，无独立运行时）
              │
        ┌─────┴──────────────┐
        │ 澄清协议          │ 迭代定位（prompt / schema / 编排）
        │ 生成器（映射 spec）│
        └─────┬──────────────┘
              │ 读取参考，产出文件
              ▼
         Pi 扩展项目（用户本地）
              │  pi install . && pi
              ▼
         可运行的 agent demo
```

**关键边界**：元 agent 没有独立运行时，它是一份协议 + 参考 + 模板，宿主 agent（Claude Code）是执行者。这使 skill 足够薄、足够可靠——真正的智能由宿主 agent 提供，skill 负责「把对的上下文喂给宿主」。

---

## 5. 能力分级库（Pi 接口丝滑接入的关键）

Pi 扩展 API 按复杂度分为五层，每层一个 Markdown，内含**验证过的代码模式**（可复制粘贴的骨架 + 注意事项）：

| 层级 | 内容 | 覆盖的 Pi API |
|---|---|---|
| **L1 core-tools** | 基本 LLM 可调用工具 | `registerTool`、TypeBox schema、`ToolResult` |
| **L2 commands-state** | 斜杠命令 + 有状态工具 | `registerCommand`、状态管理 |
| **L3 interactive-ui** | 交互式 UI | `ctx.ui.notify / select / custom`、问卷 |
| **L4 events-interception** | 事件与拦截 | `pi.on`、tool override、permission gate |
| **L5 advanced** | 高级编排 | sub-agents、MCP、sandbox、plan mode |

**使用机制**：

- 澄清阶段判断需求落在哪几层；
- 生成阶段从对应层取骨架组装；
- 迭代时用户说「加个 X」，元 agent 定位 X 所属层，取对应模式。

**扩展机制（保证「后期可完整扩展」不是空话）**：

能力分级库是一个**可增长的注册表**，不是一次性写死的东西：

- **新增一个 Pi 接口 = 新增/补全一个 md 文件**（在对应层级加入验证过的代码模式），核心协议（`SKILL.md`）无需改动；
- **升层**：L5 从「目录+指针」升级为「深度接入」，就是把它对应的 md 补全为完整代码模式，接入路径明确；
- **版本演进**：Pi 升级 → 编译通过率指标下降 → 定位过时的能力文件 → 更新该文件。

因此 MVP 用 L1-L3 不会锁死能力上限，L4-L5 是预留的扩展点，接入成本可控。

**两个明确约束（如实声明）**：

1. L1-L4 在 v1 完整覆盖；L5 先给「已知接口目录 + 指针」，深度接入放到迭代中按需补全。
2. 能力库需**锚定 Pi 版本号**，并用「编译通过率」指标自动守护——Pi 升级导致生成代码编译不过时，指标下降即暴露参考库过时。

---

## 6. 评测体系（三层可自动化指标）

对 skill **自身**的评测，产出可写进 README 和面试 PPT 的量化分数。

> **澄清：benchmark 任务集是「固定测评样本」，不是「能力上限」。** 它用于给 skill 打可复现的分数（每次跑同一组题才能对比）。skill 的能力是通用的——任何可收口到 L1-L3 的 agent 需求都能构建，这 5 个任务只是「抽样考题」。能力边界由 §5 的能力分级（L1-L3）决定，不由 benchmark 决定。

### 任务设计原则

当前 5 个 benchmark 任务按以下原则设计，保证可复现、可解释、可扩展：

| 原则 | 落地方式 |
|---|---|
| **确定性** | 每个任务都有明确输入/输出或“包含”断言，不依赖随机性、网络或外部服务；`eval` 可在离线环境稳定复跑。 |
| **跨能力层** | calculator / unit-converter / weather / word-count 覆盖 L1 工具层，todo 覆盖 L2 有状态层；L3 UI 因交互形态不易自动断言，暂不放入 benchmark。 |
| **参数多元化** | 覆盖字符串、数字、多参数、空输入等不同形态（如 `"2+2"`、`1 km→m`、`""`），防止生成器只背一个模板。 |
| **工具数量 scale** | 从单工具（calculator / weather / word-count）到双工具且有状态（todo），验证“最小工具集”与“多工具+状态”两种生成复杂度。 |
| **不依赖外部服务** | weather 使用模拟数据而非真实 API，避免网络/密钥导致评分不稳定。 |
| **全部 L1-L2** | 当前 benchmark 是“抽样考题”，刻意控制在稳定且易自动验证的 L1-L2；L3-L5 留给后续扩展，避免把交互/高级能力硬塞进自动化评估。 |

### ① 生成正确率（底线，全自动）
- **编译通过率**：生成的 `extensions/*.ts` 过 `tsc --noEmit` 的比例；
- **加载成功率**：`pi -e <file>` 被 Pi 成功加载的比例。

### ② 行为正确率（eval 通过率）
- 标准 benchmark 任务集（3-5 个固定需求，覆盖 L1-L3，见 §2 的 `benchmark/tasks/`）；
- 对每个任务：生成 → 编译 → 跑其自带 `eval/` → 记录 X/N 通过；
- 产出分数表，如「benchmark 5 任务，eval 平均通过率 82%」。

### ③ 迭代收敛能力（差异化指标）
- 给定一个优化需求（如「给它加个查天气工具」），衡量元 agent 是最小 diff 还是全量重写；
- 可量化：保留原代码比例、修改文件数、迭代到 eval 全过所需轮数。

**三层指标共同构成面试叙事**：「我不仅写了一个能搭 agent 的 agent，还为它建了 benchmark，并用编译通过率反哺守护它对 Pi API 的认知——Pi 升级导致生成出错时，指标会先告诉我。」

---

## 7. 范围边界（YAGNI）

**v1 支持**：响应消息 + 调用 1-5 个工具 + 一个系统 prompt + 可选有状态（L1-L3 能力）。

**v1 不做**：

- 多 sub-agent 编排、MCP 集成、复杂权限系统（L5，v2+）；
- agent 级端到端评测（不确定、难）——v1 做**工具级评测** + 少量端到端冒烟测试，诚实声明；
- 独立 Pi 扩展 / fork Pi（已明确舍弃）。

---

## 8. 技术栈

| 项 | 选择 | 理由 |
|---|---|---|
| skill 载体 | Claude Code skill（`SKILL.md` + frontmatter） | 用户当前环境；机制成熟 |
| 生成的 agent | TypeScript（Pi 扩展） | Pi 原生扩展语言，jiti 免编译 |
| 参考/协议 | Markdown | 宿主 agent 天然可读 |
| 评测 runner | TypeScript / Node 脚本 | 与 Pi 生态一致，跑 tsc / pi / eval |

---

## 9. 风险与对策

| 风险 | 对策 |
|---|---|
| 生成错误的 API 代码 | 能力分级库 + 强制「生成前先读参考」+ 编译通过率守护 |
| Pi API 快速演进 | 锚定版本号 + 编译通过率指标自动暴露过时 |
| 退化成一键模板生成器 | 澄清协议 + 迭代闭环 + 三层评测（尤其迭代收敛）撑起深度 |
| 范围膨胀 | 明确 v1 只做 L1-L3 + 轻量 benchmark |

---

## 10. 里程碑（建议顺序）

1. **M1 参考与模板**：能力分级库（L1-L3 完整）+ 模板骨架，先让「生成正确率」可测。
2. **M2 协议**：SKILL.md 四阶段协议（澄清 / 生成 / 迭代 / 评测）。
3. **M3 评测**：benchmark 任务集 + runner（编译通过率 + eval 通过率 + 迭代收敛）。
4. **M4 打磨**：README 演示脚本、文档、面试叙事。
