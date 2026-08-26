# unit-converter-agent
- 目标：做单位换算 agent（长度）。
- 输入：value + from + to（如 1, "km", "m"）。
- 输出：换算结果字符串。
- 工具：convert(value, from, to) → 结果。
- 能力层：L1。
- 成功标准（eval）：convert(1,"km","m") → "1000"；convert(100,"cm","m") → "1"。
