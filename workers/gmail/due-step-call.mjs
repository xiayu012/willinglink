// 叫网站 AI 走“信到期”那一步（lib/fretgone/brain/due-step.ts）。只有团队测试的对话在服务器上存了底稿，别人的叫了也不会调模型。
import { signWho } from './who.mjs';

// 邮件对话的待办不认浏览器，认签过名的寄件地址。
export async function askDueStep({ vid = '', who = '', id, base = 'https://fretgone.com', request = fetch }) {
  const res = await request(`${base}/api/open/brain`, {
    method: 'POST', headers: { 'content-type': 'application/json', cookie: `fg_team=1${vid ? `; fg_vid=${vid}` : ''}` },
    body: JSON.stringify({ due: id, test: true, bare: true, ...(who ? { who, whoSig: signWho(who) } : {}) }), signal: AbortSignal.timeout(290_000),
  });
  if (!res.ok) throw new Error(`site ${res.status}`);
  const done = (await res.text()).trim().split('\n').map((l) => JSON.parse(l)).find((x) => x.t === 'done');
  return done ? String(done.text || '') : '';
}

// 叫网站之前收信程序被重启，或者网站正好在换版本：那一步一直停在 waiting，业主什么都收不到。10 分钟还没走的再叫一次，只再叫一次。
export async function retryDueSteps({ sql, step = askDueStep }) {
  const rows = await sql`insert into fretgone.funnel_event (flow, step, ref) select 'due_retry', d.step, d.id::text from fretgone.funnel_event d
    where d.flow = 'due_step' and d.ref = 'waiting' and (d.step like 'web:%' or d.step like 'email:%') and d.created_at between now() - interval '6 hours' and now() - interval '10 minutes'
      and not exists (select 1 from fretgone.funnel_event o where o.flow = 'due_retry' and o.ref = d.id::text)
    order by d.id limit 5 returning step, ref`;
  for (const r of rows) void Promise.resolve(step({ ...(r.step.startsWith('email:') ? { who: r.step.slice(6) } : { vid: r.step.slice(4) }), id: Number(r.ref) })).catch((e) => console.error('Due step retry not run:', r.ref, e.message));
  return rows.length;
}
