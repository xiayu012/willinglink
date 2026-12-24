// 事情发生时的统一出口（2026-12-24，jimmy 定的方向：AI 一步步走到事情办完，由真事推，不靠空问“然后呢”）。
// 现在只记库：fretgone.case_event，建表语句在 lib/db/migrations/manual/fretgone-case-event.sql。不改任何现有行为，也没有人读它推动 AI。
// 记不上（表还没建、库抖动）只打一行日志。收信流程在事务里，事务里一条语句出错整笔作废，所以能开 savepoint 就开。
import { pathSteps } from './path-run.mjs';

/** @param {any} db @param {string} event @param {string} ref @param {object} [facts] @param {string | null} [conversation] */
export async function noteEvent(db, event, ref, facts = {}, conversation = null) {
  const put = (q) => q`insert into fretgone.case_event (event, ref, facts, conversation) values (${event}, ${ref}, ${q.json ? q.json(facts) : facts}, ${conversation})`;
  try {
    await (db.savepoint ? db.savepoint((sp) => put(sp)) : put(db));
  } catch (e) {
    console.error('Case event not noted:', event, ref, e.message);
  }
  // “走通的一串”里也记一步（只追加到团队测试开过的行，见 path-run.mjs）。
  if (event === 'follow_due' || event === 'reply_received' || event === 'photos_added') await pathSteps(db, { conversation, ref }, [{ t: event, case: ref }]);
}
