/* 路上每个节点的三个计数：走到、了结、对方不理（2026-12-23 jimmy：“成功的东西就给它强化了”；先只记，不拿来挑路）。
 * 节点写成“路/步”。同一件事（ref）在同一个节点上，同一种只记一次，所以计数就是件数。
 * 不另建表，记在 fretgone.funnel_event 里（flow = 'node'，step 是哪一种，detail 是节点）。看数：
 *   select detail as node, step, count(*) from fretgone.funnel_event where flow = 'node' group by 1, 2 order by 1, 2;
 * 要分是哪种信：按 ref 连 fretgone.escalation_case，看 subject。
 * 口径：了结 = 业主回了 DONE，算在当时走到的那一步；对方不理 = 到期还没有了结或没人接。
 *   对方只是回了一句不算了结。第二封是我们写好交给业主寄的，走到 = 交给了他，寄没寄不知道，所以它没有“对方不理”。 */
export const NODES = /** @type {const} */ (['letter/first', 'letter/second', 'office/email', 'office/call', 'office/second-email']);
export const NODE_COUNTS = /** @type {const} */ (['reached', 'closed', 'ignored']);

/** 记一次。写不进去不影响正事。 @param {any} db @param {typeof NODES[number]} node @param {typeof NODE_COUNTS[number]} what @param {string} ref */
export async function countNode(db, node, what, ref) {
  if (!NODES.includes(node) || !NODE_COUNTS.includes(what) || !ref) return;
  try {
    await db`insert into fretgone.funnel_event (flow, step, ref, detail) select 'node', ${what}::text, ${ref}::text, ${node}::text
      where not exists (select 1 from fretgone.funnel_event where flow = 'node' and step = ${what} and ref = ${ref} and detail = ${node})`;
  } catch (e) {
    console.error('Node count failed:', node, what, /** @type {Error} */ (e).message);
  }
}
