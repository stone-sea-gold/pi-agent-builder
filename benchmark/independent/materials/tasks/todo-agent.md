# todo-agent
- 目标：做待办管家 agent。
- 输入：添加待办的文本；列出命令。
- 输出：已添加确认；待办列表。
- 工具：add_todo(text)；list_todos()。有状态。
- 能力层：L2。
- 成功标准（eval）：add_todo("买牛奶") 后 list_todos() 包含 "买牛奶"。
