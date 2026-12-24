// 测试用：判断模型换成写死的处境。
import type { Sign } from "./signs";
export const has = (...found: Sign[]) => (s: Sign) => found.includes(s);
export const seen = (...found: Sign[]) => async () => ({ found, usd: 0 });
