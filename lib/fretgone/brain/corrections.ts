import postgres from "postgres";

// 事后更正（jimmy 2026-12-21：“你作为一个异步的观察者，事后阅读一下……立即再跟着发一条消息，告诉用户刚才哪里的话说错了”）。
// 更正由开发讨论串里的 AI 读过真实对话后写下（scripts/watch-chats.mjs），这里只管送到。
// 借用 fretgone.funnel_event：flow = 'correction'，step 是这个人的键（和 plate.ts 一样），ref 是 waiting / told，detail 是要说的话。
// 网页的由页面来取，说出去以后才记成 told；邮件和短信由收信程序发（workers/gmail/corrections.mjs）。
async function withDb<T>(fallback: T, run: (sql: ReturnType<typeof postgres>) => Promise<T>): Promise<T> {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return fallback;
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    return await run(sql);
  } catch (e) {
    console.warn("correction failed", e instanceof Error ? e.message.slice(0, 160) : "unknown");
    return fallback;
  } finally {
    await sql.end().catch(() => {});
  }
}

export const waitingFor = (key: string) =>
  withDb<{ id: number; text: string }[]>([], async (sql) =>
    (await sql`select id::int as id, detail as text from fretgone.funnel_event where flow = 'correction' and step = ${key} and ref = 'waiting' and created_at > now() - interval '60 days' order by id limit 5`).map((r) => ({ id: Number(r.id), text: String(r.text) })));

export const markTold = (key: string, ids: number[]) =>
  withDb(undefined, async (sql) => {
    await sql`update fretgone.funnel_event set ref = 'told' where flow = 'correction' and step = ${key} and ref = 'waiting' and id in ${sql(ids)}`;
  });
