import "server-only";

import { after } from "next/server";
import { recordStep } from "@/lib/fretgone/funnel";
import { agentName } from "@/lib/fretgone/open/guides";

// 检查点：公开页面被谁（哪家 AI / 浏览器）以什么形式打开。ref 跟邮件主题里的个案编号一致，
// 之后收信程序记的 sent_to_board 用同一个 ref，就能算出"AI 打开页面 → 业主真的寄出"的转化。
// 只记 AI 名字，不记 IP、不记用户填的内容。在响应发出之后再写库，不拖慢页面。
export function logOpen(
  step: "page" | "md" | "json" | "index" | "llms" | "a2a" | "mcp" | "chat" | "suggest",
  ua: string | null,
  ref: string | null,
  detail: string
) {
  after(() =>
    recordStep(
      "open_guide",
      step,
      ref,
      `${detail} ${agentName(ua)}`.trim().slice(0, 200)
    )
  );
}
