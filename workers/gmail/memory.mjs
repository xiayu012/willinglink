// 小区档案（2026-12-13 jimmy："听到的事要引发连锁反应，像人一样敏锐；花钱也愿意"）。
// 一处入口：所有渠道的话都进 intake_message；这里逐条记事实，事实变了就让模型把整份档案重读一遍，
// 交出具体动作。动作只有三样：改档案（功能跟着变）、给本人发一句、报给公司。没有按功能写的规则。
import { createHash, randomBytes } from 'node:crypto';
import { think } from './brain.mjs';
import { communityFor } from './intake.mjs';
import { knownPlans } from './emergency-intake.mjs';

const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 12);
export const addressOf = (s) => (String(s || '').match(/[^\s<>,;"]+@[^\s<>,;"]+/) || [''])[0].toLowerCase();

/** 这个发信人归哪份档案。认不出身份（网页访客等）返回 null。 */
export async function profileKey(sql, sender) {
  const email = addressOf(sender);
  if (email) {
    if (/no-?reply|mailer-daemon|postmaster|@fretgone\.com$/.test(email)) return null;
    return (await communityFor(sql, email)) || `u_${hash(email)}`;
  }
  const phone = String(sender || '').replace(/[^\d+]/g, '');
  if (phone.replace(/\D/g, '').length < 10) return null;
  return (await knownPlans(sql, phone))[0] || `p_${hash(phone)}`;
}

// 主动发出去的话由代码把两关（不靠叮嘱模型）：引的法条号必须在这次打开过的页面里出现过；超长在句末截断。
export const uncited = (text, seen) => (String(text).match(/§+\s*\d[\w.:-]*\w/g) || []).map((c) => c.replace(/^§+\s*/, '')).filter((n) => !seen.join('\n').includes(n));
export const whole = (text, max = 900) => (text.length <= max ? text : text.slice(0, max).replace(/[^.!?。！？\n]*$/, '').trim());

const readFacts = (sql, community) => sql`select id, key, value, quote, source, certainty, private, created_at from fretgone.community_fact where community=${community} order by id desc limit 120`;

/** 给某个发信人看得到的档案：公开的事实，加他自己说过的。不带是谁说的。 */
export async function factsFor(sql, sender) {
  const community = await profileKey(sql, sender);
  if (!community) return '';
  const me = addressOf(sender) || String(sender);
  return (await readFacts(sql, community)).filter(f => !f.private || f.source === me)
    .map(f => `${f.key}: ${f.value} (${f.certainty})`).join('\n').slice(0, 2500);
}

/** 读档案时查到、还没跟他说过的事（最近一天）：由回信的那个 AI 决定要不要带一句。 */
export async function findingsFor(sql, sender) {
  const community = await profileKey(sql, sender);
  const me = addressOf(sender) || String(sender);
  const rows = community ? await sql`select a.detail from fretgone.community_action a join fretgone.intake_message m on m.id = a.message_id
    where a.community = ${community} and a.kind = 'found' and a.created_at > now() - interval '1 day' and lower(m.sender) like ${'%' + me + '%'} order by a.created_at desc limit 2` : [];
  return rows.map(r => r.detail).join('\n');
}

/** 本人打开网页用的链接参数；没有档案返回 ''。 */
export async function profileLink(sql, sender) {
  const community = await profileKey(sql, sender);
  const [p] = community ? await sql`select token from fretgone.community_profile where community=${community}` : [];
  return p ? `https://fretgone.com/?c=${p.token}` : '';
}

async function extract(row, community, { sql, apiKey, request }) {
  const out = await think({
    sql, apiKey, request, purpose: 'memory_facts', tools: [], maxSteps: 2, timeout: 30_000,
    system: 'Note what this message tells us about their homeowner community.',
    user: `Channel: ${row.channel}\nFrom: ${row.sender}\n\n${String(row.body).slice(0, 4000)}`,
    answer: {
      state: { type: 'string', description: 'US state' }, property_type: { type: 'string', enum: ['hoa', 'condo'] },
      facts: { type: 'array', items: { type: 'object', properties: { key: { type: 'string' }, value: { type: 'string' }, quote: { type: 'string', description: 'their exact words, if any' } }, required: ['key', 'value'] } },
    }, required: ['facts'],
  });
  const known = await readFacts(sql, community);
  const fresh = [];
  // 归类和分辨由代码做：原话里找得到引文才算他说的，否则算猜的；除州和类型外都只给本人看。
  const said = String(row.body).toLowerCase();
  const told = [...(out?.state ? [{ key: 'state', value: out.state }] : []), ...(out?.property_type ? [{ key: 'property_type', value: out.property_type }] : []), ...(out?.facts || []).filter(f => !['state', 'property_type'].includes(String(f.key).toLowerCase()))];
  for (const f of told.slice(0, 20)) {
    const key = String(f.key || '').toLowerCase().slice(0, 60), value = String(f.value || '').slice(0, 300);
    if (!key || !value || known.some(k => k.key === key && k.value.toLowerCase() === value.toLowerCase())) continue;
    const proof = String(f.quote || (key === 'state' || key === 'property_type' ? value : '')).trim().toLowerCase();
    const certainty = proof && said.includes(proof) ? 'said' : 'guess';
    await sql`insert into fretgone.community_fact (community, key, value, quote, source, certainty, private, message_id)
      values (${community}, ${key}, ${value}, ${String(f.quote || '').slice(0, 300)}, ${addressOf(row.sender) || row.sender}, ${certainty}, ${key !== 'state' && key !== 'property_type'}, ${row.id})`;
    fresh.push({ key, value, certainty });
  }
  return fresh;
}

/** 档案里现在认定的值：说过的压过猜的，新的压过旧的。 */
export function settle(facts) {
  const rank = { verified: 3, said: 2, guess: 1 };
  const best = new Map();
  for (const f of [...facts].sort((a, b) => Number(a.id) - Number(b.id))) {
    const cur = best.get(f.key);
    if (!cur || rank[f.certainty] >= rank[cur.certainty]) best.set(f.key, f);
  }
  return Object.fromEntries([...best].map(([k, f]) => [k, f.value]));
}

async function react(community, row, fresh, { sql, apiKey, send, request }) {
  const me = addressOf(row.sender) || row.sender;
  const facts = await readFacts(sql, community);
  const profile = settle(facts);
  const visible = facts.filter((f) => !f.private || f.source === me);
  const [p] = await sql`insert into fretgone.community_profile (community, token, profile) values (${community}, ${randomBytes(9).toString('base64url')}, ${JSON.stringify(profile)}::text::jsonb)
    on conflict (community) do update set profile = excluded.profile, updated_at = now() returning token`;
  const seen = [];
  const out = await think({
    seen, sql, apiKey, request, purpose: 'memory_react', tools: ['search_code', 'read_file', 'web_search', 'open_page', 'report_to_team'], maxSteps: 10, budgetMs: 150_000, timeout: 40_000,
    extra: {
      remember: {
        description: 'Write something you found about this community into its file, with the page you got it from.',
        properties: { key: { type: 'string' }, value: { type: 'string' }, source_url: { type: 'string' } }, required: ['key', 'value', 'source_url'],
        run: async (a) => {
          const key = String(a.key || '').toLowerCase().slice(0, 60), value = String(a.value || '').slice(0, 300), url = String(a.source_url || '').slice(0, 300);
          if (!key || !value || !/^https:/.test(url)) return 'Needs a key, a value and the https page it came from.';
          // 网上查到的只算猜测：本人说过的话压过它。
          await sql`insert into fretgone.community_fact (community, key, value, quote, source, certainty, private, message_id)
            values (${community}, ${key}, ${value}, ${url}, 'web', 'guess', false, ${row.id})`;
          return 'Written down.';
        },
      },
    },
    system: 'New facts arrived. Say in a few sentences what this person must hear because of them, and what our company must know; leave either empty if nothing.',
    user: `Just learned:\n${fresh.map(f => `${f.key}: ${f.value} (${f.certainty})`).join('\n')}\n\nWhole file, newest first:\n${visible.map(f => `${f.key}: ${f.value} (${f.certainty})`).join('\n').slice(0, 6000)}\n\nTheir message:\n${String(row.body).slice(0, 2000)}`,
    answer: { message: { type: 'string', description: 'under 80 words' }, team: { type: 'string' } }, required: ['message'],
  });
  // 查资料时可能记了新东西：档案按最新的再算一次。
  const after = JSON.stringify(settle(await readFacts(sql, community)));
  await sql`update fretgone.community_profile set profile = ${after}::text::jsonb, updated_at = now() where community = ${community}`;
  const note = (kind, detail) => sql`insert into fretgone.community_action (community, kind, detail, message_id) values (${community}, ${kind}, ${detail.slice(0, 2000)}, ${row.id})`;
  await note('profile', after);
  const team = String(out?.team || '').trim();
  if (team) {
    await note('team', team);
    await sql`insert into fretgone.intake_message (channel, sender, body, status, facts_at) values ('ai_finding', 'memory', ${team.slice(0, 2000)}, 'new', now())`;
  }
  const message = whole(String(out?.message || '').trim());
  if (!message) return;
  // 邮件里只有一个 AI 开口（2026-12-19 实测：业主刚写信问楼道灯，这里先寄了一封“你应该知道”，一分半后回信 AI 又回一封，
  // 而且前一封把业主自己说过的话用第三人称复述了一遍）。查到的先记下，回信时由那个 AI 看着办。
  if (row.channel === 'email') return void (await note('found', message));
  // 主动开口一天最多一次。
  const [{ n }] = await sql`select count(*)::int as n from fretgone.community_action where community=${community} and kind='message' and created_at > now() - interval '1 day'`;
  const to = addressOf(row.sender) || String(row.sender);
  if (n >= 1 || !['email', 'sms'].includes(row.channel) || uncited(message, seen).length) return void (await note('held', message));
  await note('message', message);
  await send(to, { subject: 'Something you should know about your community', body: `${message}\n\nYour page: https://fretgone.com/?c=${p.token}\n\nFretGone AI assistant` });
}

export async function memoryClock(deps) {
  const { sql, apiKey } = deps;
  if (!apiKey) return;
  const rows = await sql`update fretgone.intake_message set facts_at = now()
    where id in (select id from fretgone.intake_message where facts_at is null and channel <> 'ai_finding' and created_at > now() - interval '1 day' order by id limit 5)
    returning id, channel, sender, body`;
  for (const row of rows) {
    try {
      const community = await profileKey(sql, row.sender);
      if (!community) continue;
      const fresh = await extract(row, community, deps);
      if (fresh.length) await react(community, row, fresh, deps);
    } catch (e) {
      console.error('memory failed:', row.id, e.message);
    }
  }
}
