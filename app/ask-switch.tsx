"use client";

import { useEffect, useState } from "react";
import { AskSearch } from "./ask-search";
import { BrainChat } from "./brain-chat";

// 新 AI 试用开关：?brain=1 用新的，别人照旧。满意后删掉这个文件和旧的 AskSearch。
export function AskSwitch() {
  const [brain, setBrain] = useState(false);
  useEffect(() => setBrain(new URLSearchParams(location.search).get("brain") === "1"), []);
  return brain ? <BrainChat /> : <AskSearch />;
}
