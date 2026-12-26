// 看一件事从头到尾走过哪些步。只读。用法：POSTGRES_URL=… node scripts/matter-line.mjs <案号>
import postgres from 'postgres';
import { matterLine } from '../workers/gmail/matter-line.mjs';

const ref = process.argv[2];
if (!ref || !process.env.POSTGRES_URL) throw new Error('用法：POSTGRES_URL=… node scripts/matter-line.mjs <案号>');
const sql = postgres(process.env.POSTGRES_URL, { max: 1, idle_timeout: 5 });
try {
  const { steps, missing } = await matterLine(sql, ref);
  const day = (s) => (s.day ? s.at : new Date(s.at).toLocaleString('sv-SE', { timeZone: 'America/Los_Angeles' }).slice(0, 16));
  for (const s of steps) console.log(`${day(s).padEnd(17)}${s.who}${s.to ? ` → ${s.to}` : ''}  ${s.did}  ${JSON.stringify(s.facts ?? {})}  [${s.sure}, ${s.from}]`);
  if (!steps.length) console.log('没有记录');
  for (const m of missing) console.log('少了一段：', m);
} finally {
  await sql.end();
}
