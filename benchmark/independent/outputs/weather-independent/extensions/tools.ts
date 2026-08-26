// Pure tool logic. Keep these functions free of Pi harness imports so
// eval/run-eval.ts can import and test them directly.
export type ToolInput = { [key: string]: unknown };
export type ToolOutput = string;

// Mock weather data — no real API. Maps a few city names to mock weather
// strings (per the task: 模拟数据，无真实 API).
const MOCK_WEATHER: Record<string, string> = {
  北京: "北京：晴，25°C，微风",
  上海: "上海：多云，27°C，东南风3级",
  广州: "广州：雷阵雨，30°C，南风2级",
  深圳: "深圳：阴，29°C，微风",
  成都: "成都：小雨，22°C，北风1级",
  杭州: "杭州：晴，26°C，东风2级",
  武汉: "武汉：多云转晴，28°C，南风3级",
  西安: "西安：晴天，23°C，东北风2级",
  重庆: "重庆：雾转多云，20°C，微风",
};

export const tools: Record<string, (input: ToolInput) => Promise<ToolOutput> | ToolOutput> = {
  // get_weather(city) → weather string for the given city (mock data).
  get_weather(input) {
    const city = String(input.city ?? "").trim();
    return MOCK_WEATHER[city] ?? `未找到「${city}」的天气数据（模拟数据目前只覆盖部分城市）`;
  },
};