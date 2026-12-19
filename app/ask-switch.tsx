"use client";

import { useState } from "react";
import { AskSearch } from "./ask-search";
import { BrainChat } from "./brain-chat";

// 首页的对话框（2026-12-19 起用唯一的 AI，六篇没见过的真实帖子对比：花费约旧导购的七分之一，快三四倍）。
// 旧导购只留作备用：AI 第一句就答不了时（每日上限、服务出错）换上它，用户写的话不丢。它稳定一阵后连同 ask-search.tsx、open/guide*.ts 的流程一起删。
export function AskSwitch() {
  const [down, setDown] = useState<string | null>(null);
  return down === null ? <BrainChat onDown={setDown} /> : <AskSearch initial={down} />;
}
