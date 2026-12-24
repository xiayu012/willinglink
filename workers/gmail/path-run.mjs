// 走通的一串（2026-12-24 jimmy 点头“把走通的一串记下来，让下次同样的处境直接照走”；现在只做记，不做照走：没有任何代码或模型读它）。
// 表 fretgone.path_run（lib/db/migrations/manual/fretgone-path-run.sql），看数用 scripts/path-runs.mjs。
// 只记事实，不记用户说的正文。只对团队测试：新的一行只有网站回话那条团队测试路径会开（open: true），
// 别处只往已经开着的行后面追加，所以真实用户一个字都不会进来。记不上只打一行日志。
/** @param {any} db
 *  @param {{ conversation?: string | null, cid?: string, open?: boolean, ref?: string | null, outcome?: string | null }} target
 *  @param {{ t: string, [k: string]: unknown }[]} steps */
export async function pathSteps(db, { conversation = null, cid = '', open = false, ref = null, outcome = null }, steps) {
  if (!steps.length) return;
  const at = new Date().toISOString();
  // ::text::jsonb：直接写 ::jsonb 时 postgres.js 会把这串 JSON 再编码一层。
  const added = JSON.stringify(steps.map((s) => ({ ...s, at })));
  const same = JSON.stringify([{ case: ref || '' }]);
  const put = (q) => (open
    ? q`insert into fretgone.path_run (conversation, cid, steps, outcome) values (${conversation}, ${cid}, ${added}::text::jsonb, ${outcome})
        on conflict (conversation, cid) do update set steps = fretgone.path_run.steps || excluded.steps, outcome = coalesce(excluded.outcome, fretgone.path_run.outcome)`
    // 先认记过这个案号的那一行；认得出对话时，没有就记在这个对话最新的一行。
    : q`update fretgone.path_run set steps = steps || ${added}::text::jsonb, outcome = coalesce(${outcome}::text, outcome) where id = (
        select id from fretgone.path_run where (${conversation}::text is null or conversation = ${conversation}::text) and (${conversation}::text is not null or steps @> ${same}::text::jsonb)
        order by (steps @> ${same}::text::jsonb) desc, id desc limit 1)`);
  try {
    // 收信流程在事务里，一条语句出错整笔作废，能开 savepoint 就开。
    await (db.savepoint ? db.savepoint((sp) => put(sp)) : put(db));
  } catch (e) {
    console.warn('Path step not noted:', steps[0].t, e.message);
  }
}
