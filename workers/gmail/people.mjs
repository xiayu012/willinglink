// 认人（2026-12-13 jimmy："收了这么多数据，连是不是真人、是我们还是别人都分不清"）。
// 一处算清，页面、提醒、汇总都用它。不存结论：每次从原始记录现算，所以历史数据也一起认出来，规则改了全部跟着改。
//
// 身份靠这些串起来：浏览器里的固定编号(vid)、邮箱、电话、草稿编号(ref)。
// IP 只用来认"自己人"，不用来合并两个人（一个出口后面可以有很多人）。

const BOT_UA = /bot|crawl|spider|slurp|GPT|Claude|anthropic|preview|facebookexternal|python|curl|wget|axios|okhttp|go-http|java\/|vercel|monitor|scan|Lighthouse/i;
// 大量云主机爬虫固定冒充这台旧 iPhone（2026-12-13 记录里十几个不同国家同一串）。
const FAKE_UA = /iPhone OS 13_2_3 /;
const TEST_UA = /HeadlessChrome|fretgone-selftest|^node$|playwright|puppeteer/i;
const TEST_EMAIL = /@(agentmail\.to|example\.(com|org|net))\b|@[\w.-]+\.test\b/i;
const TEST_PHONE = /^\+1500555|^\+1\d{3}55501\d\d$/;
// 只有浏览器里点出来的步骤才说明有人在页面上；其它步骤是服务器记的。
const PAGE_STEP = /^(draft_click|state_chosen|situation_chosen|draft_open)$/;

// 群发和系统邮件不是人。
const AUTO_EMAIL = /no-?reply|mailer-daemon|^notifications?@|^updates?@|@(e|email|mailp)\./i;

export const emailOf = (s) => (String(s || '').match(/[^\s<>,;"]+@[^\s<>,;"]+\.[a-z]{2,}/i) || [''])[0].toLowerCase();
export const phoneOf = (s) => {
  const t = String(s || '');
  if (!/^\+?[\d\s().-]{10,}$/.test(t.trim())) return '';
  const d = t.replace(/\D/g, '');
  return d.length === 10 ? `+1${d}` : d.length >= 11 ? `+${d}` : '';
};
export const REF_IN_SUBJECT = /\[FG-[A-Z]{2}-([a-z0-9]{6,12})/i;

// 同一个人（同一浏览器编号）不可能同时是电脑和手机；同时出现就是在开发者工具里模拟手机，只有开发 / 测试的人会这样。
const emulated = (uas) => { const d = new Set(uas.map((u) => device(u)).filter(Boolean)); return (d.has('Windows') || d.has('Mac')) && (d.has('iPhone') || d.has('iPad') || d.has('Android')); };
const device = (ua = '') => (/iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : '');

/**
 * visits: {created_at, ip, ua, vid, city, region, country, method, path, referer, client}
 * events: {created_at, flow, step, ref, detail, vid}
 * messages: {created_at, channel, sender, body}
 * team: [{kind: 'ip'|'email'|'phone'|'vid', value}]
 */
export function resolvePeople({ visits = [], events = [], messages = [], team = [], profiles = [] }) {
  const parent = new Map();
  const find = (k) => { if (!parent.has(k)) parent.set(k, k); let x = k; while (parent.get(x) !== x) x = parent.get(x); parent.set(k, x); return x; };
  const join = (a, b) => parent.set(find(a), find(b));
  const visitKey = (v) => (v.vid ? `vid:${v.vid}` : `fp:${v.ip}|${v.ua}`);

  // 同一 IP + 同一浏览器串：没带编号的请求（页面首次打开时还没有）归给当时带编号的那一个。
  const vidByFp = new Map();
  for (const v of visits) if (v.vid) vidByFp.set(`${v.ip}|${v.ua}`, v.vid);
  const vkey = (v) => (v.vid ? `vid:${v.vid}` : vidByFp.has(`${v.ip}|${v.ua}`) ? `vid:${vidByFp.get(`${v.ip}|${v.ua}`)}` : visitKey(v));

  for (const v of visits) find(vkey(v));
  // 早先的步骤记录没带编号：它是一次 /api/fretgone/event 请求，同一时刻的那条访问记录就是发的人。
  const sends = visits.filter((v) => /\/api\/fretgone\/event/.test(v.path || '')).map((v) => [new Date(v.created_at).getTime(), v]);
  const sender = (e) => { const t = new Date(e.created_at).getTime(); const hit = sends.find(([at]) => Math.abs(at - t) < 3000); return hit ? vkey(hit[1]) : ''; };
  const steps = events.filter((e) => PAGE_STEP.test(e.step)).map((e) => ({ ...e, key: e.vid ? `vid:${e.vid}` : sender(e) || (e.ref && e.ref.length >= 6 ? `ref:${e.ref}` : '') })).filter((e) => e.key);
  const refKey = new Map();
  for (const e of steps) {
    find(e.key);
    if (e.ref && e.ref.length >= 6) { join(`ref:${e.ref}`, e.key); refKey.set(e.ref.toLowerCase(), `ref:${e.ref}`); }
  }
  const msgKey = (m) => (/^vid:/.test(m.sender || '') ? m.sender : emailOf(m.sender) ? `email:${emailOf(m.sender)}` : phoneOf(m.sender) ? `phone:${phoneOf(m.sender)}` : '');
  for (const m of messages) {
    const k = msgKey(m);
    if (!k) continue;
    find(k);
    const ref = String(m.body || '').match(REF_IN_SUBJECT)?.[1]?.toLowerCase();
    if (ref && refKey.has(ref)) join(k, refKey.get(ref));
  }

  // 我们回信里的个人链接 ?c=<口令>：点开它的浏览器就是收信的人（2026-12-18：应聘者的浏览器和他的来信本来被算成两个人）。
  const owner = new Map(profiles.flatMap((pr) => (pr.emails || []).map((e) => [String(pr.token), e.toLowerCase()])));
  for (const vis of visits) {
    const tok = String(vis.path || '').match(/[?&]c=([\w-]{6,})/)?.[1];
    const mail = tok && owner.get(tok);
    if (mail) join(vkey(vis), `email:${mail}`);
  }

  const people = new Map();
  const of = (k) => {
    const root = find(k);
    if (!people.has(root)) people.set(root, { keys: new Set(), visits: [], events: [], messages: [] });
    const p = people.get(root);
    p.keys.add(k);
    return p;
  };
  for (const v of visits) of(vkey(v)).visits.push(v);
  for (const e of steps) of(e.key).events.push(e);
  for (const m of messages) { const k = msgKey(m); if (k) of(k).messages.push(m); }

  const ours = new Map(team.map((t) => [`${t.kind}:${String(t.value).toLowerCase()}`, t.note || '']));
  const out = [...people.values()].map((p) => describe(p, ours)).filter(Boolean);
  // 2026-12-18 jimmy：自己人的出口 IP 会变（家宽换地址），只靠登记的那一个会把自己的测试算成真人。
  // 所以：凡是已认定是自己人 / 测试的人用过的 IP，同一 IP 上其它"真人 / 只看过"的访客，一律跟着认成自己人。
  // 代价：和我们同一出口 IP 的真人会被误归（极少见）；好处：不会再把自己的测试算进真人访客。
  const ourIps = new Set(out.filter((p) => p.label === 'team' || p.label === 'test').flatMap((p) => p.ips));
  for (const p of out) if ((p.label === 'human' || p.label === 'looked') && p.ips.some((ip) => ourIps.has(ip))) [p.label, p.reason] = ['team', '和我们自己 / 测试用的是同一个网络出口'];
  return out.sort((a, b) => b.last - a.last);
}

function describe(p, ours) {
  const all = [...p.visits, ...p.events, ...p.messages];
  if (!all.length) return null;
  const at = all.map((x) => new Date(x.created_at).getTime());
  const emails = [...new Set(p.messages.map((m) => emailOf(m.sender)).filter(Boolean))];
  const phones = [...new Set(p.messages.map((m) => phoneOf(m.sender)).filter(Boolean))];
  const vids = [...p.keys].filter((k) => k.startsWith('vid:')).map((k) => k.slice(4));
  const uas = p.visits.map((v) => v.ua || '');
  const clients = p.visits.map((v) => v.client).filter(Boolean);
  const ranPage = clients.length > 0 || vids.length > 0 || p.events.length > 0;
  const acted = clients.some((c) => c.kind === 'act') || p.events.length > 0 || p.messages.length > 0;

  let label, reason;
  const teamHit = p.visits.some((v) => v.team === '1') ? '浏览器带着我们打的"自己人"标记（?team=1）'
    : p.visits.find((v) => ours.has(`ip:${v.ip}`)) ? '用过我们自己的网络'
    : emails.some((e) => ours.has(`email:${e}`)) ? '我们自己的邮箱'
    : phones.some((e) => ours.has(`phone:${e}`)) ? '我们自己的电话'
    : vids.some((v) => ours.has(`vid:${v.toLowerCase()}`)) ? '标记过的自己设备' : '';
  if (teamHit) [label, reason] = ['team', teamHit];
  else if (emulated(uas)) [label, reason] = ['test', '同一个浏览器编号既是电脑又是手机：开发者工具的手机模拟，是自己人在测试'];
  else if (emails.some((e) => TEST_EMAIL.test(e)) || phones.some((n) => TEST_PHONE.test(n)) || uas.some((u) => TEST_UA.test(u)) || clients.some((c) => String(c.webdriver) === 'true')) [label, reason] = ['test', '测试邮箱、测试号码或自动化浏览器'];
  else if (!p.visits.length && emails.length && (emails.every((e) => AUTO_EMAIL.test(e)) || p.messages.every((m) => m.spam))) [label, reason] = ['bot', '系统、群发或推销邮件'];
  else if (!p.messages.length && (uas.some((u) => BOT_UA.test(u)) || uas.some((u) => FAKE_UA.test(u)))) [label, reason] = ['bot', '爬虫的浏览器标识'];
  else if (!p.messages.length && !p.visits.length) [label, reason] = ['unknown', '那时还没记下是谁在点'];
  else if (!p.messages.length && !ranPage) [label, reason] = ['bot', '只抓了网页，从没真正运行页面'];
  else if (acted) [label, reason] = ['human', p.messages.length ? '给我们发过话' : '在页面上动手操作了'];
  else [label, reason] = ['looked', '打开过页面，没有任何操作'];

  const place = [...p.visits].reverse().find((v) => v.city || v.country) || {};
  return {
    label, reason,
    id: vids[0] || emails[0] || phones[0] || [...p.keys][0],
    emails, phones, vids,
    ips: [...new Set(p.visits.map((v) => v.ip).filter(Boolean))],
    where: [place.city, place.region, place.country].filter(Boolean).join(', '),
    device: [...new Set(uas.map(device).filter(Boolean))].join(' / '),
    from: p.visits.map((v) => v.client?.referrer || v.referer || '').find((r) => r && !/fretgone\.com/.test(r)) || '',
    first: Math.min(...at), last: Math.max(...at),
    pages: p.visits.filter((v) => v.method !== 'BEACON').length || (p.visits.length ? 1 : 0),
    seconds: clients.reduce((n, c) => n + (c.kind === 'leave' ? Number(c.seconds) || 0 : 0), 0),
    did: [...p.events.map((e) => ({ at: new Date(e.created_at).getTime(), what: [e.flow, e.step, e.detail].filter(Boolean).join(' · ') })),
      ...p.messages.map((m) => ({ at: new Date(m.created_at).getTime(), what: `${m.channel}: ${String(m.body || '').replace(/\s+/g, ' ').slice(0, 200)}` })),
      ...p.visits.filter((v) => v.client?.clicked || v.client?.opened).map((v) => ({ at: new Date(v.created_at).getTime(), what: [v.client.clicked && `点了 ${v.client.clicked}`, v.client.opened && `看过 ${v.client.opened}`].filter(Boolean).join('；') }))].sort((a, b) => a.at - b.at),
  };
}

/** 自己人和测试的来信，不该进"漏了什么"的通读。 */
export function isOurs(sender, team = []) {
  const e = emailOf(sender), n = phoneOf(sender);
  return TEST_EMAIL.test(e) || TEST_PHONE.test(n) || team.some((t) => (t.kind === 'email' && t.value.toLowerCase() === e) || (t.kind === 'phone' && t.value === n) || (t.kind === 'vid' && sender === `vid:${t.value}`));
}

/** 从库里读原始记录并认人。 */
export async function loadPeople(sql, { days = 30 } = {}) {
  const [visits, events, messages, team, profiles] = await Promise.all([
    sql`select created_at, ip, ua, vid, city, region, country, method, path, referer, client, headers->>'x-fg-team' as team from fretgone.visit where created_at > now() - ${days} * interval '1 day' order by id desc limit 20000`,
    sql`select created_at, flow, step, ref, detail, vid from fretgone.funnel_event where created_at > now() - ${days} * interval '1 day' order by id desc limit 10000`,
    sql`select m.created_at, m.channel, m.sender, left(m.body, 600) as body,
      coalesce((select bool_and(i.kind = 'spam') from fretgone.intake_item i where i.message_id = m.id), false) as spam
      from fretgone.intake_message m where m.channel <> 'ai_finding' and m.created_at > now() - ${days} * interval '1 day' order by m.id desc limit 3000`,
    sql`select kind, value, note from fretgone.team_key`,
    sql`select community, token from fretgone.community_profile`,
  ]);
  // 口令 → 收信邮箱：每个来信邮箱算出它的档案编号（和回信时同一个算法），对上口令表。
  const { profileKey } = await import('./memory.mjs');
  const byCommunity = new Map(profiles.map((r) => [r.community, String(r.token)]));
  const owners = new Map();
  for (const email of new Set(messages.map((m) => emailOf(m.sender)).filter(Boolean))) {
    const token = byCommunity.get(await profileKey(sql, email).catch(() => null));
    if (token) owners.set(token, [...(owners.get(token) || []), email]);
  }
  return resolvePeople({ visits: [...visits].reverse(), events: [...events].reverse(), messages: [...messages].reverse(), team, profiles: [...owners].map(([token, emails]) => ({ token, emails })) });
}
