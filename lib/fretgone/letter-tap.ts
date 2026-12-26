import type postgres from "postgres";

// 网页上点了发信：记下这个案号是哪个浏览器的对话（letter_ref），对方回信就接回那段对话。
// 这个入口谁都能调，而案号印在邮件标题上：寄信人没留下点击的案子，收信人可以抢先记上，把别人的回信接到自己这里（2026-12-26 九号发现，查过没发生过）。
// 所以只在案号还没人见过的时候记：寄信人总是先点、后寄；我们这里已经有这个案号了，再来点的就不是他。查不成也不记。
/** 存案号的表。新功能的案子表要加进来。 */
export const BY_REFERENCE = ["escalation_case", "group_case", "follow_up_case", "fine_dispute_case", "account_dispute_case", "public_records_case", "records_reply_case", "special_meeting_petition", "emergency_plan", "emergency_report", "repair_case", "hazard_report", "ev_charger_case", "lien_contest_case", "presuit_case"];
export const BY_REF = ["violation_case", "board_consent", "owner_survey", "special_assessment", "who_case"];

type Sql = Pick<ReturnType<typeof postgres>, "unsafe">;
export async function noteLetterTap(sql: Sql, ref: string, vid: string | null) {
  const known = [...BY_REFERENCE.map((t) => `select 1 from fretgone.${t} where reference = $1`), ...BY_REF.map((t) => `select 1 from fretgone.${t} where ref = $1`)];
  const rows = await sql.unsafe(`insert into fretgone.funnel_event (flow, step, ref, vid) select 'letter_ref', 'tap', $1::text, $2::text where not exists (${known.join(" union all ")}) returning id`, [ref, vid]);
  return rows.length > 0;
}
