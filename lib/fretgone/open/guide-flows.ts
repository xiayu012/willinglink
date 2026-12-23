import { LISTED, MANIFESTS } from "@/lib/fretgone/features/defs";
import { POWERS } from "@/workers/gmail/owner-powers.mjs";

// 一个功能实际会做什么：几步说明 + 它写出来的信（2026-12-19 jimmy：导购推荐时“是没有阅读帖子呢，还是没有阅读我们的功能代码流程”——
// 此前只给它一句简介，它就会去推荐向董事会索要秘书已明说不存在的会议记录）。
export function flowText(id: string, state = ""): string {
  try {
    const m = MANIFESTS.find((x) => x.id === id);
    if (m) {
      const steps = typeof m.steps === "function" ? m.steps({}) : m.steps;
      return [`Steps: ${steps.map((s) => `${s.title}. ${s.text}`).join(" ")}`, `The letter it writes: ${m.letter({ ...m.defaults, ...(state ? { state } : {}) })}`].join("\n").slice(0, 2400);
    }
    const own = LISTED.find((x) => x.id === id)?.steps;
    if (own) return `Steps: ${own.map((s) => `${s.title}. ${s.text}`).join(" ")}`.slice(0, 2400);
    const p = (POWERS as Record<string, { blurb?: string; general?: { intro?: string; asks?: { text: string }[] } }>)[id];
    if (p?.general) return [`Steps: ${p.general.intro ?? ""}`, `The letter it writes asks the board to: ${(p.general.asks ?? []).map((a) => a.text).join("; ")}`].join("\n").slice(0, 2400);
  } catch (error) {
    console.warn("Guide flow text failed", id, error instanceof Error ? error.message.slice(0, 80) : "unknown");
  }
  return "";
}
