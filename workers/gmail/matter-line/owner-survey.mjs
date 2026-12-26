// 董事会向业主征求意见（owner_survey*）：起草、发出、各户回答、截止、结果发给业主。留言和名字不带。
// 一户只留最后一次回答（表里后答盖先答），改答之前那次的时间没有存。
const iso = (d) => new Date(d).toISOString();

export const source = {
  name: 'owner-survey',
  async read(db, given) {
    const ref = String(given).replace(/^OS:/, '');
    const [s] = await db`select stage, created_at, sent_at, closed_at, shared_at from fretgone.owner_survey where ref = ${ref}`;
    if (!s) return [];
    const out = [{ at: iso(s.created_at), who: 'board', did: 'survey_drafted', sure: 'hard' }];
    const [homes] = await db`select count(distinct coalesce(home, id))::int as homes from fretgone.owner_survey_person where ref = ${ref} and role = 'owner' and active`;
    if (s.sent_at) out.push({ at: iso(s.sent_at), who: 'board', did: 'survey_sent', to: 'owner', facts: { homes: homes?.homes ?? 0 }, sure: 'hard' });
    const answers = await db`select choice, by_board, at from fretgone.owner_survey_answer where ref = ${ref} order by at`;
    for (const a of answers) out.push({ at: iso(a.at), who: a.by_board ? 'board' : 'owner', did: a.by_board ? 'answer_recorded' : 'survey_answered', ...(a.by_board ? {} : { to: 'board' }), facts: { choice: a.choice }, sure: a.by_board ? 'soft' : 'hard' });
    if (s.closed_at) {
      // 按 OS: 案号读整条线时，letter.mjs 已从 case_event 出过“截止”这一步。
      const [noted] = String(given).startsWith('OS:') ? await db`select 1 as seen from fretgone.case_event where ref = ${given} and event = 'survey_done' limit 1` : [];
      if (s.stage === 'cancelled') out.push({ at: iso(s.closed_at), who: 'board', did: 'survey_withdrawn', sure: 'hard' });
      else if (!noted) out.push({ at: iso(s.closed_at), who: 'us', did: 'survey_closed', to: 'board', facts: { answered: answers.length }, sure: 'hard' });
    }
    if (s.shared_at) out.push({ at: iso(s.shared_at), who: 'board', did: 'result_shared', to: 'owner', sure: 'hard' });
    return out;
  },
};
