# 独立答卷验证（Independent Validation）

> 目的：用与主仓库“隔离”的子代理材料包，验证 `SKILL.md` 协议本身是否自足——不依赖作者记忆、不依赖额外口头提示，仅凭材料包就能生成可编译、eval 全过的 Pi 扩展。

## 目录结构

```
benchmark/independent/
├── materials/                  # 给隔离子代理的完整材料包
│   ├── SKILL.md
│   ├── references/             # 与主仓库同步的参考库
│   ├── templates/              # 与主仓库同步的模板
│   └── tasks/                  # 5 个任务描述（每个子代理只拿其中一个）
└── outputs/                    # 5 个隔离子代理的产物
    ├── calculator-independent/
    ├── unit-converter-independent/
    ├── todo-independent/
    ├── weather-independent/
    └── word-count-independent/
```

## 复测步骤（半自动）

1. 为每个任务准备一个**上下文隔离**的子代理会话。
2. 给该子代理只提供：
   - `materials/SKILL.md`
   - `materials/references/`
   - `materials/templates/`
   - 对应的单个任务文件（如 `materials/tasks/calculator-agent.md`）
3. 要求子代理按 `SKILL.md` 四阶段协议生成项目，输出到
   `outputs/<task>-independent/`。
4. 对每个产物执行：

   ```bash
   cd outputs/<task>-independent
   npx tsc --noEmit
   npx tsx eval/run-eval.ts
   ```

5. 汇总 compileRate 与 evalRate。

## 已归档结果

截至 demo 快照，5 个隔离子代理独立答卷：

- compileRate = 1.0（5/5 项目编译通过）
- evalRate = 1.0（14/14 用例通过）
- 任务覆盖：calculator / unit-converter / todo（L2 有状态）/ weather / word-count

## 与主仓库的同步约定

- `materials/SKILL.md`、`materials/references/`、`materials/templates/`
  应与主仓库根目录的对应文件保持一致。
- 已归档的 `outputs/` 是历史答卷快照，不随主仓库模板改动自动更新；如需复测，请按上述步骤重新生成。
