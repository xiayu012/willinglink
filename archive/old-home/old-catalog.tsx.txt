"use client";

import { useSyncExternalStore, type ReactNode } from "react";

// 首页默认只有聊天，功能目录收起（jimmy 2026-12-24：功能按钮要融掉）；地址带 ?old=1 才铺回来。
// 弹层不在这里：聊天和邮件里的 #xxx-preview 链接照样打得开。
const never = () => () => {};
const wanted = () => new URLSearchParams(window.location.search).get("old") === "1";

export function OldCatalog({ children }: { children: ReactNode }) {
  return useSyncExternalStore(never, wanted, () => false) ? <>{children}</> : null;
}
