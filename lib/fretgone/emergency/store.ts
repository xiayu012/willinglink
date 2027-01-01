import "server-only";

import postgres from "postgres";

// 网站各处共用的数据库连接。
export function sqlClient() {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) throw new Error("no database");
  return postgres(url, { max: 1, idle_timeout: 5 });
}
