// 钱和法院这几类案子的经过，时间都记在 fretgone.funnel_event（flow + 案号）。matter-line/ 里各来源共用。
// 表里的 stage 只有现在这一刻、没有当时时间，这里不猜；没记进 funnel_event 的步骤就接不上。
export const iso = (d) => new Date(d).toISOString();

// 业主在功能页上的点击：只有“点开邮件去发”算一步，其余页面步骤不进线。
const PAGE = new Set(['state_chosen', 'draft_click', 'second_click', 'mail_self', 'mail_us', 'forms_filled']);

/** 这个功能这一案记下的步骤。map 认得的步骤返回它的写法，不认得返回 null。
 *  @returns {Promise<any[]>} */
export async function funnelSteps(db, flow, ref, map) {
  const rows = await db`select step, created_at from fretgone.funnel_event where flow = ${flow} and ref = ${ref} order by id`;
  return rows.flatMap((r) => {
    const step = String(r.step);
    const known = step === 'draft_click' ? { who: 'owner', did: 'send_tapped', sure: 'hard' } : PAGE.has(step) ? null : map(step);
    return known ? [{ at: iso(r.created_at), ...known }] : [];
  });
}

/** 业主自己回信说的。 */
export const said = (did, facts) => ({ who: 'owner', did, to: 'us', ...(facts ? { facts } : {}), sure: 'soft' });
/** 程序到日子发给业主的邮件（记下这一步时不管发没发出去）。 */
export const mailed = (kind) => ({ who: 'us', did: 'notice_sent', to: 'owner', facts: { kind: String(kind).slice(0, 40), channel: 'email' }, sure: 'hard' });
/** 抄送到我们这里的那封寄给董事会的信。 */
export const toBoard = { who: 'owner', did: 'letter_sent', to: 'board', sure: 'mid' };
export const written = { who: 'us', did: 'letter_written', to: 'owner', sure: 'hard' };

/** 表里的日期只留最后一次说的那个，所以只挂在最后一个同类步骤上。 */
export function dateOnLast(steps, did, on) {
  const last = steps.findLast((s) => s.did === did);
  if (last && on) last.facts = { ...last.facts, on };
  return steps;
}
