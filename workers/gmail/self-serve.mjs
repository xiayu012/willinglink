// 用户一句话改工具（jimmy 2026-12-12 定方向）。我们贴在用户手边，像扳手；每个小区手感不同，
// 所以用户提了，就该马上改。一套共用代码 + 每个小区自己的设置，三类改动：
//   1) 改设置：大多数要求属于这一类，只改这个小区自己的数据，几秒生效，可撤销。（还没接哪样）
//   2) 加规则：用现有积木拼，只对这个小区生效。（TODO(auto-dev)：积木还没做，现在规则类意见也走第 3 类）
//   3) 新功能：AI 写代码放在只对这个小区打开的开关后面，自动把关、上线、请提要求的人验收。
//      推广到别的小区不等 jimmy 点头（"效率不要卡在我这个人身上"），由我们自己判断。
//
// 第 3 类由回信的 AI 交过来，流水线在 feature-pipeline.mjs + .github/workflows/auto-feature.yml + /api/fretgone/feature-request；
// 项目里还没有的东西（密钥、关开关行为不变的检查、审查任务等）用 TODO(auto-dev) 留空。谁说了算、同一小区意见冲突这些先不管（jimmy 说他来解决）。

// ---------------- 功能开关：每个小区一份 ----------------

/** 功能的默认值。新功能（第 3 类）默认关，只对提要求的小区打开。 */
export const FEATURE_DEFAULTS = {};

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
