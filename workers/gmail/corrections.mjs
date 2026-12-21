// 事后更正：写给邮件和短信用户的，由收信程序发出去（网页的由页面自己取，见 lib/fretgone/brain/corrections.ts）。
// 只发给自己先来找过我们的人（step 是对话记录里的键）；一条只发一次，发失败的记成 failed，不自动重发。

/** @param {{ sql: any, send: (to: string, mail: { subject: string, body: string }) => Promise<unknown>, text: (to: string, words: string) => Promise<unknown> }} deps */
export async function correctionClock({ sql, send, text }) {
  const rows = await sql`update fretgone.funnel_event set ref = 'told' where flow = 'correction' and ref = 'waiting'
    and (step like 'email:%' or step like 'sms:%') and created_at > now() - interval '3 days' returning id, step, detail`;
  for (const r of rows) {
    const [kind, to] = [r.step.slice(0, r.step.indexOf(':')), r.step.slice(r.step.indexOf(':') + 1)];
    try {
      if (kind === 'sms') await text(to, r.detail);
      else {
        // 修理公司是小区以外的人：对外不报 FretGone 名字。
        const [vendor] = await sql`select 1 from fretgone.emergency_plan where lower(array_to_string(vendors, ' ')) like ${`%${to}%`} limit 1`;
        await send(to, { subject: 'A correction to our last message', body: `${r.detail}\n\n${vendor ? 'Automated assistant' : 'FretGone AI assistant'}` });
      }
    } catch (e) {
      console.error('correction not sent:', r.id, e.message);
      await sql`update fretgone.funnel_event set ref = 'failed' where id = ${r.id}`;
    }
  }
  return rows.length;
}
