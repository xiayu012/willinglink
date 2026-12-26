// 修理公司回信接单或拒接了，接回在私人页面上批过值班方案的那位董事跟网站 AI 的对话（2026-12-26）。
// 一张单一个编号（方案号-单号），同一封不接两遍、次数上限都按单算。董事原来收的邮件一封不少。
import { replyStep, tappedFrom } from './escalation.mjs';

export async function vendorAnswered(db, ref, number, { letter, sender, reply, step }) {
  const tap = await tappedFrom(db, ref);
  if (!tap) return false;
  const one = `${ref}-${number}`;
  if (!(await tappedFrom(db, one))) await db`insert into fretgone.funnel_event (flow, step, ref, vid) values ('letter_ref', 'tap', ${one}, ${tap.vid})`;
  return replyStep(db, { reference: one, letter }, sender, reply, step);
}
