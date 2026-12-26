// 这封信是在哪段网页对话里点出去的：把那段对话里发生过的事接上（path_run，只有团队测试的对话才有）。
import { tappedFrom } from '../escalation.mjs';

const STEP = {
  user_said: { who: 'owner', did: 'told_us', to: 'us' },
  own_letter: { who: 'us', did: 'letter_written', to: 'owner' },
  feature_letter: { who: 'us', did: 'letter_written', to: 'owner' },
  sent_click: { who: 'owner', did: 'send_tapped' },
  due_step: { who: 'us', did: 'next_step_given', to: 'owner' },
  reply_step: { who: 'us', did: 'next_step_given', to: 'owner' },
};

export const source = {
  name: 'conversation',
  async read(db, ref) {
    const tap = await tappedFrom(db, ref);
    if (!tap) return [];
    // 只取提到这个案号的那一段对话：同一个浏览器还可能聊过别的事。
    const rows = await db`select steps from fretgone.path_run where conversation = ${`web:${tap.vid}`} order by id`;
    const row = rows.find((r) => (r.steps ?? []).some((s) => s.case === ref));
    return (row?.steps ?? []).flatMap((s) => {
      const known = STEP[s.t];
      if (!known || !s.at || (s.case && s.case !== ref)) return [];
      return [{ at: new Date(s.at).toISOString(), ...known, ...(s.feature ? { facts: { feature: String(s.feature) } } : {}), sure: s.t === 'sent_click' ? 'soft' : 'hard' }];
    });
  },
};
