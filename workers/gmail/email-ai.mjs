import { isChinese } from './talk-language.mjs';
import { signWho } from './who.mjs';
import { escalationTag, newEscalationRef } from './thread-tags.mjs';
// 邮件渠道上的 AI（2026-12-13 jimmy："在那个对话的渠道上安装上 AI 就好了，不用按一个个功能看"）。
// 固定代码照常发它的模板；这里独立看每一封来信，读得到双方往来（包括刚发的模板），决定要不要再补一句。
// 往来记录就是 Gmail 本身，功能代码一行不用改。
import { guardReply, onlyCommand, spendDay } from './brain.mjs';
import { handLetterOwner } from './hand-letter.mjs';
import { factsFor, findingsFor, profileLink } from './memory.mjs';
import { communityFor } from './intake.mjs';
import { HOTLINE } from './emergency-intake.mjs';
import { collectAttachmentParts } from './mail-parts.mjs';
import { MAX_FILE_BYTES, MAX_FILES, readFiles } from './read-files.mjs';
import { buildsFor, requestBuild } from './feature-pipeline.mjs';

const WAIT_SECONDS = 90; // 让固定流程先发完，像 HR：系统邮件先到，人再跟一句。
const DAILY_PER_PERSON = 6; // 也防两个机器人对聊
// 只认这两个确切地址（我们自己的测试信箱），不按前缀认。
const UNLIMITED = new Set(['fg-owner1@agentmail.to', 'fg-vendor1@agentmail.to']);
// 到上限不能一声不吭（2026-12-24）：当天第一次超限回这一封固定的话，不调模型。
const OVER_LIMIT = {
  en: `We have already answered six of your emails today, so we will not answer this one. Please write to us again tomorrow. If anyone is in danger or water, fire or gas is damaging a home right now, call 911, or call or text our emergency line at ${HOTLINE}.`,
  zh: `今天我们已经回复过您六封邮件，这一封不再回复，请您明天再写信给我们。如果现在有人有危险，或者水、火、燃气正在损坏房屋，请拨 911，或者打电话、发短信到我们的紧急热线 ${HOTLINE}。`,
};
export const NOT_A_PERSON = /no-?reply|do-?not-?reply|mailer-daemon|postmaster|notifications?@|@fretgone\.com$/i;

const SITE = 'https://fretgone.com';

/** 和网站上是同一个 AI（2026-12-19 jimmy：“以后我包括电子邮件啊，各种渠道都会接上这个 AI”）：这里只把往来递过去、把话和信拿回来。
 *  网站正在部署或出错时隔一会儿再试；三次都不行就这封不补话（功能自己的回执照发）。 */
export async function askTheBrain({ text, background, outsider = false, mayBuild = false, attached = '', who = '', fromName = '', reply = false, prior, request = fetch, waits = [0, 30_000, 90_000] }) {
  for (const wait of waits) try {
    if (wait) await new Promise(r => setTimeout(r, wait));
    const res = await request(`${SITE}/api/open/brain`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text, background, outsider, mayBuild, attached, channel: 'email', who, whoSig: signWho(who), fromName, reply }), signal: AbortSignal.timeout(305_000),
    });
    if (!res.ok) throw new Error(`site ${res.status}`);
    const done = (await res.text()).trim().split('\n').map(l => JSON.parse(l)).find(x => x.t === 'done');
    if (!done) throw new Error('no answer');
    const said = String(done.text || '').trim();
    const letters = (done.drafts || []).map(d => (d.body
      ? `----- Letter: ${d.title} -----\nSubject: ${d.subject || d.title}${d.cc ? `\nCc: ${d.cc}` : ''}\n\n${d.body}`
      : `${d.title}: ${SITE}${d.href}`));
    const mine = (done.owns ?? [done.own]).filter((x) => x?.body);
    for (const x of mine) letters.push(ownBlock(x, isChinese(text), priorFor(x, prior, mine.length)));
    return { reply: /^NOTHING\.?$/i.test(said) && !letters.length ? '' : said.replace(/\n*^NOTHING\.?$/im, '').trim(), letters, build: done.build, forms: done.forms };
  } catch (e) {
    console.error('site AI did not answer:', e.message);
    // 超时说明网站那边多半已经跑完、花过钱、记过账了：不重发（网站自己最长跑 300 秒）。
    if (e.name === 'TimeoutError') break;
  }
  return null;
}

/** 这一封接着以前哪一封：同一个主题的才算；双方都只有一封时，换了主题也算同一封。 */
export function priorFor({ subject }, prior, count = 1) {
  const all = [prior ?? []].flat(), flat = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
  return all.find((x) => flat(x.subject) === flat(subject)) ?? (count === 1 && all.length === 1 ? all[0] : undefined);
}

/** AI 自己写的信（网页上是单独的信框）：邮件里放在署名后面。写给董事会、经理的，主题带追踪编号并抄送我们，
 *  和功能信一样接得上 14 天跟进；写给小区以外的人，信里没有我们。 */
export function ownBlock({ subject, body, watch, check = [], notes = [], sendAs }, zh = false, prior) {
  // 同一条往来里重出的信沿用第一封的主题和案号，跟进不分成两头（2026-12-24 邮件实测：第二封主题是占位字、另开了案号）。
  // 这一封改写给小区以外的人了，就不是同一封，照新的算。
  const greeting = body.split('\n').find((l) => /^\s*(?:dear\b|to\b|hello\b|hi\b)/i.test(l)) ?? '';
  const outsider = watch !== true && /neighbou?r|county|city of|insur|contractor|vendor|attorney|counsel|collection|department/i.test(greeting);
  const same = prior && (prior.tag ? !outsider : watch !== true) ? prior : undefined;
  const track = same ? Boolean(same.tag) : watch === true;
  const ask = check.length ? `${zh ? '寄出前请核对信里这几句。这些您没有跟我们说过，不对的请改掉或删掉：' : 'Before you send it, please check these lines. You did not tell us them, so change or delete any that are not true:'}\n${check.map((x) => `- ${x}`).join('\n')}\n\n` : '';
  const left = notes.length ? `${zh ? '这几句没有放进信里，要先有人确认。确认属实再自己加上：' : 'Left out of the letter until someone confirms it. Add it back yourself only if it is true:'}\n${notes.map((x) => `- ${x}`).join('\n')}\n\n` : '';
  // 用来开某一样的信（紧急维修）：编号、标题、抄送照它自己的，收信程序认的是这个，不是跟进的案号。
  if (sendAs) return `${ask}${left}----- Your letter -----\nSubject: ${sendAs.before}${subject}${sendAs.after}\nCc: ${sendAs.cc}\n\n${body}`;
  return `${ask}${left}----- Your letter -----\nSubject: ${same?.subject ?? subject}${track ? ` ${same?.tag ?? escalationTag(newEscalationRef())}\nCc: contact@fretgone.com` : ''}\n\n${body}`;
}

// 功能自己的案子（报修、罚款、催物业、联名……）都存在 fretgone 的表里，用户的邮箱在这几种列里。
// 按列名去找，不按功能写名单：以后新功能建了自己的表，AI 自动就看得到。
const OWNER_COLUMNS = ['owner_email', 'organizer_email', 'homeowner_email', 'initiator_email', 'reporter_email'];
const TELLING = /(^|_)(stage|status|state|subject|on|due\d*|due|hearing|number|closed_at|created_at)$/;
const PLAIN_NAME = /^[a-z_0-9]+$/;
let caseTables = null;

/** 这个人现在有哪些功能在替他办事：每件一行，只有进度和日期。 */
export async function runningCases(sql, email) {
  caseTables ??= (await sql`select table_name, column_name from information_schema.columns where table_schema = 'fretgone' and column_name = any(${OWNER_COLUMNS})`)
    .filter(x => PLAIN_NAME.test(x.table_name) && PLAIN_NAME.test(x.column_name));
  const found = await Promise.all(caseTables.map(async ({ table_name: t, column_name: c }) => {
    const rows = await sql.unsafe(`select to_jsonb(t) as row from fretgone."${t}" t where lower(t."${c}") = $1 order by to_jsonb(t)->>'created_at' desc nulls last limit 3`, [email]).catch(() => []);
    return rows.map(({ row }) => `- ${t.replace(/_/g, ' ')}: ${Object.entries(row).filter(([k, v]) => TELLING.test(k) && v != null && v !== '').map(([k, v]) => `${k.replace(/_/g, ' ')} ${String(v).slice(0, 120).replace(/T\d\d:.*$/, '')}`).join(', ')}`);
  }));
  return found.flat().slice(0, 15).join('\n');
}

/** 发件人显示名：地址前面那一截（网站当“他住哪”的线索用，只在试验开关后面）。 */
export const displayName = (from) => (/^\s*"?([^"<]*?)"?\s*</.exec(String(from || ''))?.[1] || '').slice(0, 60);
const addressOf = (s) => (String(s || '').match(/[^\s<>,;"]+@[^\s<>,;"]+/) || [''])[0].toLowerCase();
const headersOf = (msg) => new Map((msg.payload?.headers || []).map(x => [x.name.toLowerCase(), x.value]));

/** 我们发过的一封邮件里，每封信的主题和案号。 */
export function letterHeads(body) {
  return [...`\n${body}`.matchAll(/\n----- Your letter -----\r?\nSubject: ([\s\S]*?)\r?\n(?=Cc:|\r?\n)/g)].map((m) => {
    const line = m[1].replace(/\s+/g, ' ').trim(), tag = /\[FG-ES-[a-z0-9]+\]/i.exec(line)?.[0] ?? '';
    return { subject: line.replace(tag, '').trim(), tag };
  }).filter((x) => x.subject);
}

/** 这个人最近和我们的往来，从旧到新；prior 是这条邮件往来里我们给过的信，同一个主题只留头一次。 */
async function historyWith(email, currentId, threadId, { api, bodyOf }) {
  const q = encodeURIComponent(`{from:${email} to:${email}} newer_than:14d`);
  const list = (await api(`/messages?q=${q}&maxResults=10`)).messages || [];
  const out = [];
  for (const { id } of list) {
    if (id === currentId) continue;
    const msg = await api(`/messages/${encodeURIComponent(id)}?format=full`).catch(() => null);
    if (!msg || (msg.labelIds || []).includes('DRAFT')) continue;
    const who = (msg.labelIds || []).includes('SENT') ? 'We sent' : 'They wrote';
    // 我们给过信的那封要整封带上：只留开头 600 字，下一封补了新情况时 AI 看不到原信，只能叫他自己往里插一段（2026-12-24 实测）。
    const body = String(await bodyOf(msg.payload, id)).split(/\n\s*On .{5,80}wrote:|\n>/)[0].trim();
    const keep = who === 'We sent' && /\n----- (?:Your letter|Letter: )/.test(body) ? 3500 : 600;
    const letter = who === 'We sent' && threadId && msg.threadId === threadId ? letterHeads(body) : [];
    out.push({ at: Number(msg.internalDate || 0), letter, line: `${who} (${headersOf(msg).get('subject') || 'no subject'}):\n${body.slice(0, keep)}` });
  }
  out.sort((a, b) => a.at - b.at);
  return { history: out.map(x => x.line).join('\n---\n').slice(-6000), prior: out.flatMap(x => x.letter).filter((x, i, all) => all.findIndex(y => y.subject.toLowerCase() === x.subject.toLowerCase()) === i) };
}

const BY_NAME = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', txt: 'text/plain' };

/** 信里的附件（照片、PDF、文本）读成文字。签名里的小图标不算。 */
async function attachmentsOf(msg, id, { sql, api, apiKey, request }) {
  const parts = collectAttachmentParts(msg.payload)
    .map(p => ({ ...p, mimeType: p.mimeType === 'application/octet-stream' ? BY_NAME[p.filename.split('.').pop().toLowerCase()] || p.mimeType : p.mimeType }))
    .filter(p => !(p.mimeType.startsWith('image/') && p.declaredSize < 20_000))
    .slice(0, MAX_FILES);
  const files = [];
  for (const p of parts) {
    const raw = p.declaredSize > MAX_FILE_BYTES ? '' : p.inlineData || (await api(`/messages/${encodeURIComponent(id)}/attachments/${encodeURIComponent(p.attachmentId)}`).catch(() => null))?.data || '';
    files.push({ name: p.filename, type: p.mimeType, data: Buffer.from(raw, 'base64url').toString('base64') });
  }
  if (!files.length) return '';
  const read = await readFiles(files, { apiKey, ...(request ? { request } : {}) });
  if (read.usd) await sql`insert into fretgone.ai_spend (day, purpose, usd) values (${spendDay()}, 'email_files', ${read.usd})`.catch(() => {});
  return read.attached;
}

export const COUNTED_BY_ITS_OWN_FEATURE = /\[FG-(?:OS|SA|BC|GA|SL)-[a-z0-9]{6,12}\]/i;

// 业主点“告诉我们一声”寄来的那封（编号以 x0x 起，见 thread-tags.mjs）：escalation.mjs 已经回了一句并开始计时。
// 只认第一封；他在这条线上回信问话（Re:）照常接。
const ALREADY_ACKNOWLEDGED = /^(?!\s*(?:re|fwd?)\s*:).*\[FG-ES-x0x[a-z0-9]{3,9}\]/i;

/** 这封信邮件 AI 接不接：不接的回原因。answerOne 之前问它；判断“这个人后来又写过信没有”也问它（2026-12-27）。 */
async function lookAt(sourceRef, { sql, api, bodyOf, mailbox }) {
  const msg = await api(`/messages/${encodeURIComponent(sourceRef)}?format=full`);
  const h = headersOf(msg);
  const email = addressOf(h.get('from'));
  const no = (skip) => ({ skip });
  if (!email || email === mailbox.toLowerCase() || NOT_A_PERSON.test(email) || (msg.labelIds || []).includes('SENT')) return no('not a person');
  if ((h.get('auto-submitted') || 'no') !== 'no' || h.has('list-id') || /bulk|list|junk/i.test(h.get('precedence') || '')) return no('automated');
  // 计票类的来信（征询、摊派表决、董事同意书、凑票）各功能自己处理：让 AI 另外回会说出“已记下您的票”这种假话（2026-12-23 真邮件测出）。
  if (COUNTED_BY_ITS_OWN_FEATURE.test(String(h.get('subject') || ''))) return no('handled by the feature');
  if (ALREADY_ACKNOWLEDGED.test(String(h.get('subject') || ''))) return no('handled by the feature');
  // 我们代寄的信（hand-letter.mjs），收信人回给我们：他是对方，不能回他话。寄信人本人来问照常接。
  const sentForThem = /\[FG-ES-([a-z0-9]{6,12})\]/i.exec(String(h.get('subject') || ''))?.[1]?.toLowerCase();
  if (sentForThem) {
    const sender = await handLetterOwner(sql, sentForThem);
    if (sender && sender !== email) return no('handled by the feature');
  }
  // 广告看 Gmail 自己分的类。原来看“退订”标记，经群发服务发出的正常来信也带，被当广告丢了（2026-12-21 真发一封才发现）。
  if ((msg.labelIds || []).includes('CATEGORY_PROMOTIONS')) return no('advertising');
  if (!String(h.get('to') || '').toLowerCase().includes(mailbox.toLowerCase())) return no('not addressed to us');
  const message = `${h.get('subject') || ''}\n\n${await bodyOf(msg.payload, sourceRef)}`;
  const hasFiles = collectAttachmentParts(msg.payload).length > 0;
  if (!hasFiles && onlyCommand(message)) return no('nothing to add');
  // 转来的是收回来的材料：另有一封专门的阅读结果，这里再读一遍就成了两封说同一件事。他自己问了话才接。
  if (hasFiles && !/[?？]/.test(message.split(/\n[- ]*(?:Forwarded message|Begin forwarded message|From:\s)/i)[0])
    && (await sql`select 1 from fretgone.received_file where gmail_message_id=${sourceRef} limit 1`.catch(() => [])).length) return no('being read for them');
  return { msg, h, email, message, hasFiles };
}

async function answerOne(row, { msg, h, email, message, hasFiles }, deps) {
  // formAttachments 由收信程序递进来（deliver 用）：这个文件网站构建也会打包到，直接 import hand-forms（用 pdfjs-dist，网站没装）构建就失败。
  const { sql, api, bodyOf, overLimitSend, apiKey, request } = deps;
  const [{ n }] = await sql`select count(*)::int as n from fretgone.funnel_event where flow = 'ai_email' and step = 'replied' and ref = ${email} and created_at > now() - interval '1 day'`;
  if (n >= DAILY_PER_PERSON && !UNLIMITED.has(email)) {
    const [told] = await sql`select 1 from fretgone.funnel_event where flow = 'ai_email' and step = 'over_limit' and ref = ${email} and created_at > now() - interval '1 day' limit 1`;
    if (told) return 'daily limit';
    const own = `${h.get('subject') || ''}\n${String(await bodyOf(msg.payload, row.source_ref)).split(/\n\s*On .{5,80}wrote:|\n>/)[0]}`;
    await overLimitSend(email, { subject: `Re: ${String(h.get('subject') || 'your message').replace(/^re:\s*/i, '')}`, body: isChinese(own) ? OVER_LIMIT.zh : OVER_LIMIT.en });
    await sql`insert into fretgone.funnel_event (flow, step, ref) values ('ai_email', 'over_limit', ${email})`;
    return 'daily limit: told them';
  }
  // 修理公司是小区以外的人：对外不报 FretGone 名字。
  const [vendor] = await sql`select 1 from fretgone.emergency_plan where lower(array_to_string(vendors, ' ')) like ${'%' + email + '%'} limit 1`;
  const attached = hasFiles ? await attachmentsOf(msg, row.source_ref, deps).catch(e => { console.error('attachments not read:', e.message); return ''; }) : '';
  const { history, prior } = await historyWith(email, row.source_ref, msg.threadId, deps);
  const context = vendor ? 'They are a repair company an HOA board uses, outside the association.'
      : [await factsFor(sql, email), await findingsFor(sql, email).then(f => f && `What our own look into their community turned up (not told to them yet; mention only what helps): ${f}`), await profileLink(sql, email).then(l => l && `Their page, with their state already chosen: ${l}`)].filter(Boolean).join('\n');
  const running = vendor ? '' : await runningCases(sql, email).catch(e => { console.error('running cases not read:', e.message); return ''; });
  // 认得出小区的人才给“交去开发”这个动作；正在做的也告诉 AI，免得同一件事建两张单子。
  const community = vendor ? null : await communityFor(sql, email).catch(() => null);
  const builds = community ? await buildsFor(sql, community).catch(() => '') : '';
  const asked = await askTheBrain({ waits: deps.waits, who: email, fromName: displayName(h.get('from')), reply: h.has('in-reply-to') || h.has('references'), prior, mayBuild: !!community, attached, outsider: !!vendor, text: message, background: `${builds ? `Already being built or built for their community:\n${builds}\n\n` : ''}${running ? `Running now for them:\n${running}\n\n` : ''}${context ? `What we know about them:\n${context}\n\n` : ''}${history ? `Our emails with them, oldest first:\n${history}` : ''}`, request });
  if (!asked) return 'no answer';
  if (community && asked.build?.request) await requestBuild(sql, { community, requester: email, ...asked.build });
  const reply = guardReply(asked.reply, { said: message, history, outsider: !!vendor }) || (asked.letters.length ? 'Your letter is below.' : asked.forms?.length ? 'Your forms are below.' : '');
  if (!reply) return 'nothing to add';
  // 写好的回答先存下：寄出之前重启了、寄失败了，下一轮照这份寄，不再问一次。
  await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values (${ANSWER}, 'ready', ${String(row.id)}, ${JSON.stringify({
    to: email, subject: `Re: ${String(h.get('subject') || 'your message').replace(/^re:\s*/i, '')}`,
    // 署名放在信的前面：跟在信后面会被当成信的落款一起抄给董事会（2026-12-19 真实往来里看到）。
    head: `${reply}\n\n${vendor ? 'Automated assistant' : 'FretGone AI assistant'}`, letters: asked.letters, forms: asked.forms,
  })})`;
  await finishRun(sql, row.id);
  await deliver(row.id, deps);
  return 'replied';
}

const ANSWER = 'ai_email_answer';
const MOST_TRIES = 3;

/** 寄存好的那一份。认领（ready → sending）当场提交，两个实例同时看到也只寄一次；寄没寄到说不准的不重寄。 */
async function deliver(id, { sql, send, formAttachments }) {
  const [mine] = await sql`update fretgone.funnel_event set step = 'sending' where flow = ${ANSWER} and ref = ${String(id)} and step = 'ready' returning id, detail`;
  if (!mine) return;
  const a = JSON.parse(mine.detail);
  try {
    // 替他填好的表：在我们服务器上填进官方原件，只寄给他本人。
    const made = a.forms?.length ? await formAttachments(a.forms) : { attachments: [], note: '' };
    await send(a.to, { subject: a.subject, body: [a.head, made.note, ...a.letters].filter(Boolean).join('\n\n') }, made.attachments);
  } catch (e) {
    const tries = (a.tries ?? 0) + 1;
    if (e.outcome === 'rejected') await sql`update fretgone.funnel_event set step = ${tries < MOST_TRIES ? 'ready' : 'failed'}, detail = ${JSON.stringify({ ...a, tries })} where id = ${mine.id}`;
    throw e;
  }
  await sql`update fretgone.funnel_event set step = 'sent' where id = ${mine.id}`;
  await sql`insert into fretgone.funnel_event (flow, step, ref) values ('ai_email', 'replied', ${a.to})`;
}

// 网站每次上线都会重启收信程序，正在写的那封回答就没了，也没人补（2026-12-26：业主把董事会的私下回信转来问怎么办，AI 写好了，信没寄出）。
// 开始时记一条 started，要寄或不用寄时改成 finished。12 分钟还停在 started 的是被打断的：重来一次，只重来一次。
// 同一个人后来又写了信的不重来，那一封的回答读得到前面的。
const RUN = 'ai_email_run';
const startRun = (sql, id) => sql`insert into fretgone.funnel_event (flow, step, ref) values (${RUN}, 'started', ${String(id)})`;
const finishRun = (sql, id) => sql`update fretgone.funnel_event set step = 'finished' where flow = ${RUN} and ref = ${String(id)} and step = 'started'`;
async function pickUpLost(deps) {
  const { sql } = deps;
  const lost = await sql`update fretgone.funnel_event e set step = 'retried' where e.flow = ${RUN} and e.step = 'started' and e.created_at < now() - interval '12 minutes'
    and not exists (select 1 from fretgone.funnel_event o where o.flow = ${RUN} and o.step = 'retried' and o.ref = e.ref) returning e.ref`;
  for (const { ref } of lost) {
    // 这个人后来又写的信里，有邮件 AI 会接的，就由那一封答（读得到前面的）；不接的那些（回 YES、计票、自动回复）不算。
    const newer = await sql`select n.source_ref from fretgone.intake_message i join fretgone.intake_message n
      on n.channel = 'email' and n.sender = i.sender and n.created_at > i.created_at where i.id::text = ${ref}`;
    let answered = false;
    for (const n of newer) answered ||= !(await lookAt(n.source_ref, deps).catch(() => ({ skip: 'unreadable' }))).skip;
    if (answered) continue;
    console.log('email ai: picking up an answer lost in a restart', ref);
    await sql`update fretgone.intake_message set ai_checked_at = null where id::text = ${ref}`;
  }
}

/** 手上正在问、还没存下回答的那几封。 */
const asking = new Set();
/** 认领了、还没轮到的那几封。 */
const queued = new Set();

/** 主机不再给时间了：手上没写完的放回去，新实例马上接，不等 12 分钟。放完就要退出进程。 */
export async function releaseEmailAi(sql) {
  for (const id of queued) { await sql`update fretgone.intake_message set ai_checked_at = null where id = ${id}`; queued.delete(id); }
  for (const id of asking) {
    const [was] = await sql`update fretgone.funnel_event set step = 'released' where flow = ${RUN} and ref = ${String(id)} and step = 'started' returning id`;
    if (was) await sql`update fretgone.intake_message set ai_checked_at = null where id = ${id}`;
    asking.delete(id);
  }
}

export async function emailAiClock(deps) {
  const { sql, apiKey, stopping = () => false } = deps;
  if (!apiKey) return;
  // 存好没寄出的先寄（上一个实例被重启打断，或明确没寄出去）。
  const ready = await sql`select ref from fretgone.funnel_event where flow = ${ANSWER} and step = 'ready' and created_at > now() - interval '1 day' order by id limit 5`;
  for (const { ref } of ready) await deliver(ref, deps).catch(e => console.error('saved answer not sent:', ref, e.message));
  if (stopping()) return;
  await pickUpLost(deps).catch(e => console.error('lost answers not picked up:', e.message));
  const rows = await sql`update fretgone.intake_message set ai_checked_at = now()
    where id in (select id from fretgone.intake_message where channel = 'email' and ai_checked_at is null
      and created_at > now() - interval '1 day' and created_at < now() - ${WAIT_SECONDS} * interval '1 second' order by created_at limit 5)
    returning id, sender, source_ref, created_at`;
  // 同一个人连发几封：只答最新一封邮件 AI 会接的（之前的都在往来记录里）；最新那封不归它（回 YES、计票）就往前找。
  const bySender = new Map();
  for (const r of rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))) bySender.set(addressOf(r.sender), [...(bySender.get(addressOf(r.sender)) ?? []), r]);
  for (const r of rows) queued.add(r.id);
  for (const list of bySender.values()) {
    for (const r of list) {
      // 到点放回去过的不再碰。
      if (!queued.delete(r.id)) continue;
      // 要停了就不开新的，放回去给新实例。
      if (stopping()) { await sql`update fretgone.intake_message set ai_checked_at = null where id = ${r.id}`; continue; }
      try {
        const got = await lookAt(r.source_ref, deps);
        if (got.skip) { console.log('email ai:', got.skip); continue; }
        // 回答已经存过的（存完还没来得及记完成就重启了），上面那一步寄，不再问。
        const [had] = await sql`select 1 as had from fretgone.funnel_event where flow = ${ANSWER} and ref = ${String(r.id)} limit 1`;
        if (had) { await finishRun(sql, r.id); break; }
        asking.add(r.id);
        await startRun(sql, r.id);
        // 超过上限那句固定话：先记完成再寄，宁可少一封，不寄两遍。
        const send = async (...mail) => { await finishRun(sql, r.id); return deps.send(...mail); };
        console.log('email ai:', await answerOne(r, got, { ...deps, overLimitSend: send }));
      } catch (e) {
        console.error('email ai failed:', r.id, e.message);
      }
      asking.delete(r.id);
      await finishRun(sql, r.id).catch(() => {});
      break;
    }
    for (const r of list) queued.delete(r.id);
  }
}
