// 打印最近 N 条“走通的一串”（fretgone.path_run），只读。用法：node scripts/path-runs.mjs [N]（需要 POSTGRES_URL）。
import postgres from 'postgres';

export function line(r) {
  const step = ({ t, at, ...rest }) => `${t}${Object.entries(rest).filter(([, v]) => v !== '' && !(Array.isArray(v) && !v.length)).map(([k, v]) => ` ${k}=${Array.isArray(v) ? v.join(',') : v}`).join('')}`;
  return `#${r.id} ${new Date(r.started_at).toISOString().slice(0, 16)} ${r.conversation}/${r.cid || '-'} 处境=${r.situation ? JSON.stringify(r.situation) : '-'} 结局=${r.outcome || '-'} | ${r.steps.map(step).join(' → ')}`;
}

async function main() {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) throw new Error('POSTGRES_URL is not set');
  const sql = postgres(url, { max: 1 });
  const rows = await sql`select * from fretgone.path_run order by id desc limit ${Number(process.argv[2]) || 10}`;
  for (const r of rows) console.log(line(r));
  await sql.end();
}

if (process.argv[1]?.endsWith('path-runs.mjs')) main();
