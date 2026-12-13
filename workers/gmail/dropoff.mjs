// 疑似不满意 / 中途放弃（jimmy 2026-12-12："包括怀疑性质的也要检查到，比如聊了一半就不想聊了，
// 即使他没有明确说不满意"）。只看已经记下的 funnel_event 和收到的邮件，不打扰用户；
// 发现了就记一条 funnel_alert（同一种 + 同一个编号只记一次），供我们自己看。
//
//   opened_not_drafted  在首页浮层里选了州 / 情况，1 天内没点「打开邮件草稿」
//   drafted_not_sent    点了草稿按钮，1 天内我们没收到带这个编号的邮件（多半没发出去）
//   plan_stalled        紧急维修方案发给董事会 14 天还没通过
//   corrected_twice     对我们的复述连着改了两次以上（理解一直不对）
//   left_mid_request    需求单发出复述后对方回过话、之后 7 天没下文
//
// 只看最近 14 天，避免把很早的历史一次性翻出来。

export async function dropoffClock({ sql }) {
  const alert = async (kind, rows) => {
    for (const r of rows) await sql`insert into fretgone.funnel_alert (kind, ref, detail) values (${kind}, ${String(r.ref)}, ${r.detail ?? null}) on conflict do nothing`.catch(() => {});
  };
  await alert('opened_not_drafted', await sql`select e.ref, e.flow as detail from fretgone.funnel_event e
    where e.step in ('state_chosen', 'situation_chosen', 'draft_open') and e.created_at < now() - interval '1 day' and e.created_at > now() - interval '14 days'
      and not exists (select 1 from fretgone.funnel_event x where x.ref = e.ref and x.step = 'draft_click')
      and not exists (select 1 from fretgone.visit v join fretgone.team_key t on (t.kind = 'ip' and v.ip = t.value) or (t.kind = 'vid' and v.vid = t.value) where v.vid = e.vid)`);
  await alert('drafted_not_sent', await sql`select e.ref, e.flow as detail from fretgone.funnel_event e
    where e.step = 'draft_click' and e.created_at < now() - interval '1 day' and e.created_at > now() - interval '14 days'
      and length(e.ref) between 6 and 40
      and not exists (select 1 from fretgone.gmail_inbound_email g where g.subject ilike '%' || e.ref || '%' and g.received_at > e.created_at - interval '1 hour')
      and not exists (select 1 from fretgone.visit v join fretgone.team_key t on (t.kind = 'ip' and v.ip = t.value) or (t.kind = 'vid' and v.vid = t.value) where v.vid = e.vid)`);
  await alert('plan_stalled', await sql`select reference as ref, null as detail from fretgone.emergency_plan
    where status = 'proposed' and created_at < now() - interval '14 days' and created_at > now() - interval '60 days'`);
  await alert('corrected_twice', await sql`select ref, null as detail from fretgone.funnel_event
    where flow = 'feature_request' and step = 'corrected' and created_at > now() - interval '14 days' group by ref having count(*) >= 2`);
  await alert('left_mid_request', await sql`select r.id::text as ref, r.status as detail from fretgone.feature_request r
    where r.status in ('received', 'understood') and r.updated_at < now() - interval '7 days' and r.updated_at > now() - interval '14 days'
      and exists (select 1 from fretgone.funnel_event e where e.flow = 'feature_request' and e.ref = r.id::text and e.step = 'corrected')`);
}
