// 同一个人以前收到过的联名签名，给申请禁令的材料用，不让他重新收一遍（jimmy 2026-12-27：一页页功能融成几只手）。
// 两个来源：旧联名信（special_meeting_petition 的 letter 那一种）和 ask_people 的签名（owner_survey，how=sign）。
// 签名只算在他签过的那段字上：要法院命令的某一条，和签过的字里的某一句一模一样，才算这些人签过它。开会请愿、选举、提案凑票是别的事，不取。
// 谁能取：邮件认发起人本人的地址；网页只认发起这份签名的那个浏览器，或点开本人邮箱私密链接的那个（starter-talk.mjs）。打一个别人的邮箱取不到。

/** key 是 email:地址 或 web:浏览器号。返回 [{ ref, text, lines, signed: [{ name, home }], homes }]，只给有人签过的。 */
export async function signedTexts(db, key) {
  const email = String(key).startsWith('email:') ? key.slice(6).toLowerCase() : '';
  const vid = String(key).startsWith('web:') ? key.slice(4) : '';
  if (!email && !vid) return [];
  const letters = await db`select p.reference as ref, p.items, s.name, s.home, s.home_key
    from fretgone.special_meeting_petition p join fretgone.special_meeting_signature s on s.reference = p.reference
    where p.mode = 'letter' and (p.organizer_email = ${email}
      or exists (select 1 from fretgone.funnel_event f where f.flow = 'starter_talk' and f.step in ('bound', 'opened') and f.ref = p.reference and f.detail = ${vid}))
    order by p.created_at desc, s.signed_at limit 1000`;
  const asked = await db`select o.ref, o.background, a.comment as name, coalesce(h.unit, '') as home, a.home as home_key, coalesce((d.data->>'named')::boolean, false) as named
    from fretgone.owner_survey o
    join fretgone.owner_dues d on d.ref = o.ref and d.data->>'how' = 'sign'
    join fretgone.owner_survey_answer a on a.ref = o.ref and a.choice = 1 and not a.by_board
    join fretgone.owner_survey_person h on h.id = a.person_id
    where o.stage in ('open', 'closed') and (
      exists (select 1 from fretgone.owner_survey_person m where m.ref = o.ref and m.starter and lower(m.email) = ${email})
      or exists (select 1 from fretgone.funnel_event f where f.ref = o.ref and ((f.flow = 'survey_ref' and f.vid = ${vid}) or (f.flow = 'starter_talk' and f.step = 'bound' and f.detail = ${vid}))))
    order by o.created_at desc, a.at limit 1000`;
  const out = new Map();
  const add = (row, lines, text, home) => {
    if (!out.has(row.ref)) out.set(row.ref, { ref: row.ref, text, lines, signed: [], keys: new Set() });
    const one = out.get(row.ref);
    one.signed.push({ name: row.name, home });
    one.keys.add(row.home_key);
  };
  for (const r of letters) add(r, r.items || [], (r.items || []).map((x, i) => `${i + 1}. ${x}`).join('\n'), r.home);
  // 点名问的那种没有门牌，home 那格就是名字。
  for (const r of asked) add(r, sentences(r.background), r.background.trim(), r.named ? '' : r.home);
  return [...out.values()].map(({ keys, ...x }) => ({ ...x, homes: keys.size })).slice(0, 8);
}

export const sentences = (text) => String(text || '').split(/\n|(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean);

const same = (x) => String(x || '').toLowerCase()
  .replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '')
  .replace(/^(?:i|we)(?:,? the undersigned(?: owners)?,?)? (?:ask|request|demand) (?:that )?(?:the )?(?:board(?: of directors)?|association|hoa) (?:to )?/, '')
  .replace(/\s+/g, ' ').replace(/[\s.;,!]+$/, '').trim();

/** 这一条是不是这段签过的字里的一整句。半句不算：“不要修”里也含着“修”。 */
export const signedFor = (record, item) => Boolean(same(item)) && record.lines.some((l) => same(l) === same(item));

/** 放进材料的那一节：只列和 orders 对得上的签名，原文照抄，并写明签的是哪几条。 */
export function signatureLines(records, orders) {
  const out = [];
  for (const r of records || []) {
    const at = orders.flatMap((x, i) => (signedFor(r, x) ? [i + 1] : []));
    if (!at.length) continue;
    out.push(`${r.homes} ${r.homes === 1 ? 'home' : 'homes'} signed the text below. It includes ${at.length === 1 ? 'item' : 'items'} ${at.join(', ')} above.`, '', r.text, '',
      `Signed: ${r.signed.map((s) => (s.home ? `${s.name} (${s.home})` : s.name)).join('; ')}`, '');
  }
  return out.length ? ['SIGNATURES ALREADY ON FILE', ...out, 'They signed those words, not a court request. Ask each of them before you file their name.', ''] : [];
}
