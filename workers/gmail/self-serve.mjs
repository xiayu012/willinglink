// 用户一句话改工具（jimmy 2026-12-12 定方向）。我们贴在用户手边，像扳手；每个小区手感不同，
// 所以用户提了，就该马上改。一套共用代码 + 每个小区自己的设置，三类改动：
//   1) 改设置：大多数要求属于这一类，只改这个小区自己的数据，几秒生效，可撤销。（本文件已实现，先接紧急维修）
//   2) 加规则：用现有积木拼，只对这个小区生效。（TODO(auto-dev)：积木还没做）
//   3) 新功能：AI 写代码放在只对这个小区打开的开关后面，自动把关、上线、请提要求的人验收。
//      推广到别的小区不等 jimmy 点头（"效率不要卡在我这个人身上"），由我们自己判断。
//
// 现在还没有真实用户，所以这是有意的半成品：第 3 类的自动开发链路只留了明显的空（搜 TODO(auto-dev)），
// 数据表和需求单已经在记，等有真实需求时逐个填空。谁说了算、同一小区意见冲突这些先不管（jimmy 说他来解决）。

// ---------------- 功能开关：每个小区一份 ----------------

/** 功能的默认值。新功能（第 3 类）默认关，只对提要求的小区打开。 */
export const FEATURE_DEFAULTS = {
  emergency_dispatch: true, // 紧急维修整条链路（报修 → 派工 → 短信电话）
};

/** 读一个小区的开关；没设过就用默认值。community = 方案编号（以后有小区表再换）。 */
export async function featureOn(sql, community, feature) {
  const [row] = await sql`select enabled from fretgone.community_feature where community = ${community} and feature = ${feature}`;
  return row ? row.enabled : Boolean(FEATURE_DEFAULTS[feature]);
}

export async function setFeature(sql, community, feature, enabled, by) {
  await sql`insert into fretgone.community_feature (community, feature, enabled, set_by, set_at)
    values (${community}, ${feature}, ${enabled}, ${by}, now())
    on conflict (community, feature) do update set enabled = ${enabled}, set_by = ${by}, set_at = now()`;
}

// ---------------- 第 1 类：改设置（紧急维修） ----------------

/**
 * 认出一句话里的设置改动。只认很明确的说法，认不出就返回 null（交给需求单）。
 * TODO(auto-dev)：现在是关键词；以后换成模型把一句话翻译成设置改动，但输出仍必须落在这里列的几种里。
 */
export function parseSettingChange(text) {
  const t = String(text || '').trim().split('\n').find(l => l.trim())?.trim() || '';
  if (/^(off|turn (it )?off|pause|stop (the )?(emergency|plan|dispatch))\b/i.test(t)) return { kind: 'off' };
  if (/^(on|turn (it )?(back )?on|resume|restart)\b/i.test(t)) return { kind: 'on' };
  const limit = t.match(/^(?:limit|cap|spending limit)\s*(?:to|=|:)?\s*\$?\s*([\d,]{2,7})\b/i);
  if (limit) return { kind: 'limit', amount: Number(limit[1].replace(/,/g, '')) };
  return null;
}

const subj = (ref, what) => `${what} [FG-EP-${ref}]`;
const money = (n) => `$${Number(n).toLocaleString('en-US')}`;

export function settingChangedEmail(ref, change, who, plan) {
  const what = change.kind === 'off'
    ? `Emergency repairs are turned off for ${plan.community || 'your community'}. Owner reports will not go to repair companies.`
    : change.kind === 'on'
      ? `Emergency repairs are turned back on for ${plan.community || 'your community'}.`
      : `The spending limit per emergency is now ${money(change.amount)}.`;
  const undo = change.kind === 'off' ? 'Reply ON to turn them back on.' : change.kind === 'on' ? 'Reply OFF to turn them off.' : `Reply LIMIT and an amount to change it again.`;
  return {
    subject: subj(ref, change.kind === 'off' ? 'Emergency repairs turned off' : change.kind === 'on' ? 'Emergency repairs turned on' : 'Spending limit changed'),
    body: [what, '', `Changed by ${who}.`, undo, '', 'FretGone'].join('\n'),
  };
}

/** 应用设置改动，返回新的方案字段（调用方负责发邮件）。 */
export async function applySettingChange(sql, ref, change, by) {
  if (change.kind === 'off' || change.kind === 'on') await setFeature(sql, ref, 'emergency_dispatch', change.kind === 'on', by);
  if (change.kind === 'limit') await sql`update fretgone.emergency_plan set cap = ${change.amount} where reference = ${ref}`;
}

/** 报修时整条链路被关掉了：告诉报修的业主（不让他以为有人在处理）。 */
export function dispatchOffEmail(ref, plan) {
  return {
    subject: `Emergency repairs are turned off [FG-EM-${ref}]`,
    body: [
      'Fire, gas, or someone hurt: call 911 first.',
      '',
      `Your board has turned off emergency repairs for ${plan.community || 'your community'} for now.`,
      'Your report was not sent to any repair company.',
      'We forwarded it to your directors.',
      '',
      'FretGone',
    ].join('\n'),
  };
}

// ---------------- 第 3 类：需求单（新功能） ----------------

/** 认不出是设置改动的意见：记一张需求单，并回一句「收到了」。 */
export async function recordFeatureRequest(sql, { community, requester, text }) {
  const [row] = await sql`insert into fretgone.feature_request (community, requester, original_text, status)
    values (${community}, ${requester}, ${String(text).slice(0, 4000)}, 'received') returning id`;
  // TODO(auto-dev) 第 2 步：让模型把原话复述成一句「我理解你要的是……」，写进 understanding，
  //   并把这句发给提要求的人，回 YES 才进开发队列（status: received → confirmed）。
  // TODO(auto-dev) 第 3 步：confirmed 的单子派给后台编程任务（Claude Code 云端会话），在自己的分支上
  //   写代码，新功能只能挂在 FEATURE_DEFAULTS 里新加的一个开关后面（默认 false），并写测试。
  // TODO(auto-dev) 第 4 步：自动把关——全部已有测试通过；新测试通过；开关关闭时行为与改动前一致；
  //   审查任务确认没有绕过开关、没碰别的小区数据。三次不过转人工。
  // TODO(auto-dev) 第 5 步：合并部署后 setFeature(community, 新开关, true)，只对这个小区打开。
  // TODO(auto-dev) 第 6 步：请提要求的人验收；他的回复成为同一张单子的下一轮（回到第 3 步）。
  // TODO(auto-dev) 第 7 步：稳定一段时间后，由我们自己判断要不要开给别的小区或改成默认值（不等 jimmy 点头）。
  // TODO(auto-dev) 多个小区提同一件事：合并成一张单子；每张单子设成本上限。
  return row?.id ?? null;
}

export function featureRequestAck(ref, id) {
  return {
    subject: subj(ref, 'Got your suggestion'),
    body: [
      'Thank you. We got your suggestion and will follow up on it.',
      '',
      'Some changes take effect right away. Reply OFF or ON to turn emergency repairs off or on, or LIMIT 3000 to change the spending limit.',
      '',
      `Reference: #${id}`,
      '',
      'FretGone',
    ].join('\n'),
  };
}
