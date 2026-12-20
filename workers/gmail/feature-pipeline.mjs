// 新功能的自动开发（jimmy 2026-12-12："你提到的东西全都写代码，项目里还不存在的就空在那儿"）。
//
// 2026-12-19 jimmy 同意“第零关”：撤掉两个小模型和三道关。判断是不是真需求的就是正在回信的那个 AI
// （lib/fretgone/brain 的 hand_to_dev），不另装防骗模型、不多调一次、不做第二遍审查。测试和小区开关保留。
//
// 需求单的状态（fretgone.feature_request.status）：
//   confirmed  AI 交来的，等派给后台编程任务
//   building   已派给 GitHub Actions 的 auto-feature 工作流（Claude Code 在那里写代码）
//   pr_open    代码写好、检查通过、已开 PR（工作流回调 /api/fretgone/feature-request）
//   live       已合并上线，开关只对这个小区打开，已请对方验收
//   failed     没通过检查，转人工
// 对上线结果不满意就回信：AI 看得到往来，需要改就再交一张。
//
// 项目里还没有的东西，用 TODO(auto-dev) 标出来，一搜就能找到。

import { scrub } from './brain.mjs';

const REPO = () => process.env.FRETGONE_REPO || 'xiayu012/willinglink';

// 埋点（jimmy 2026-12-12："我们这个不一定好用，设埋点检查点，看看哪个环节用户不满意"）。
// 每一步都记一条 funnel_event（flow = 'feature_request', ref = 需求单编号），不满意的信号单独起名：
//   silent_live      发了上线信，7 天没回（没人理 = 也可能是不满意）
//   build_failed     自动开发没通过检查
export async function track(sql, step, id, detail = null) {
  try { await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('feature_request', ${step}, ${String(id)}, ${detail})`; } catch { /* 埋点失败不影响主流程 */ }
}

const FR_TAG = /\[FG-FR-(\d{1,12})\]/i;
export const featureRequestReference = (subject) => {
  const m = String(subject || '').match(FR_TAG);
  return m ? Number(m[1]) : null;
};
const subj = (id, what) => `${what} [FG-FR-${id}]`;

/** 开关名：fr_<编号>_<几个词>，只含小写字母数字下划线。 */
export function featureKey(id, slug = '') {
  const s = String(slug).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
  return s ? `fr_${id}_${s}` : `fr_${id}`;
}

/** 回信的 AI 交来一个需求：记单。需求里的邮箱、电话、门牌号再抹一遍（仓库是公开的）。 */
export async function requestBuild(sql, { community, requester, request, slug = '' }) {
  const understanding = scrub(request).slice(0, 2000);
  if (!understanding) return null;
  const [row] = await sql`insert into fretgone.feature_request (community, requester, original_text, understanding, status)
    values (${community}, ${requester}, ${understanding}, ${understanding}, 'confirmed') returning id`;
  if (row?.id == null) return null;
  await sql`update fretgone.feature_request set feature = ${featureKey(row.id, slug)} where id = ${row.id}`;
  await track(sql, 'understood', row.id);
  return row.id;
}

/** 这个小区已经交过的，给 AI 看：问进度时答得上，同一件事不交两遍。 */
export async function buildsFor(sql, community) {
  const rows = await sql`select understanding, status from fretgone.feature_request
    where community = ${community} and status in ('confirmed', 'building', 'pr_open', 'live', 'failed') order by id desc limit 5`;
  return rows.map(r => `- (${r.status}) ${String(r.understanding || '').slice(0, 300)}`).join('\n');
}

/** 派给 GitHub Actions 的 auto-feature 工作流。返回 true = 已派出。 */
export async function dispatchBuild(r, { token = process.env.GITHUB_DISPATCH_TOKEN?.trim(), request = fetch } = {}) {
  // TODO(auto-dev) 需要在 Vercel 的守护进程环境里设 GITHUB_DISPATCH_TOKEN（有 repo 权限的 GitHub token）。没设就停在 confirmed。
  if (!token) return false;
  const res = await request(`https://api.github.com/repos/${REPO()}/dispatches`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'content-type': 'application/json' },
    body: JSON.stringify({
      event_type: 'feature-request',
      client_payload: { id: r.id, community: r.community, feature: r.feature, understanding: r.understanding },
    }),
  });
  return res.status === 204;
}

/** 收信程序每 10 分钟跑一次：confirmed → 派给编程任务。 */
export async function featureRequestClock({ sql, dispatch = dispatchBuild }) {
  const confirmed = await sql`select * from fretgone.feature_request where status = 'confirmed' order by id limit 3`;
  for (const r of confirmed) {
    const ok = await dispatch(r).catch(e => { console.error('Feature build dispatch failed:', r.id, e.message); return false; });
    if (ok) { await sql`update fretgone.feature_request set status = 'building', updated_at = now() where id = ${r.id}`; await track(sql, 'dispatched', r.id); }
    else await track(sql, 'dispatch_blocked', r.id);
  }
  // 没人理也是信号：上线信发出 7 天没回（每张单子只记一次）。
  const silent = await sql`select id, status from fretgone.feature_request r where status = 'live' and updated_at < now() - interval '7 days'
    and not exists (select 1 from fretgone.funnel_event e where e.flow = 'feature_request' and e.ref = r.id::text and e.step = ${'silent_'} || r.status)`;
  for (const r of silent) await track(sql, `silent_${r.status}`, r.id);
  // TODO(auto-dev) 成本上限：每张单子累计的模型和 Actions 花费超过上限就停下来（项目里还没有记花费的地方）。
  // TODO(auto-dev) 合并重复需求：多个小区提同一件事时并成一张单子，开发一次、对这几个小区都打开。
}

export function liveEmail(id, understanding) {
  return {
    subject: subj(id, 'It is live for your community'),
    body: [
      'What you asked for is now live, only for your community:',
      '',
      understanding,
      '',
      'Reply if it is not right, and we will change it.',
      '',
      'FretGone',
    ].join('\n'),
  };
}
