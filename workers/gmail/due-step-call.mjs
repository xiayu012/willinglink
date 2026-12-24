// 叫网站 AI 走“信到期”那一步（lib/fretgone/brain/due-step.ts）。只有团队测试的对话在服务器上存了底稿，别人的叫了也不会调模型。
export async function askDueStep({ vid, id, base = 'https://fretgone.com', request = fetch }) {
  const res = await request(`${base}/api/open/brain`, {
    method: 'POST', headers: { 'content-type': 'application/json', cookie: `fg_team=1; fg_vid=${vid}` },
    body: JSON.stringify({ due: id, test: true, bare: true, selfstep: true }), signal: AbortSignal.timeout(290_000),
  });
  if (!res.ok) throw new Error(`site ${res.status}`);
  const done = (await res.text()).trim().split('\n').map((l) => JSON.parse(l)).find((x) => x.t === 'done');
  return done ? String(done.text || '') : '';
}
