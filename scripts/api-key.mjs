// 开、关网站 AI 的 API 钥匙（lib/fretgone/ask-api.ts）。库里只存指纹；钥匙本身只写进本机这个文件，不打印。
//   node scripts/api-key.mjs make <名字> [--lab] [--per-day 200]
//   node scripts/api-key.mjs off <名字>
//   node scripts/api-key.mjs list
import { createHash, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import postgres from 'postgres';

const [, , what, name] = process.argv;
const has = (f) => process.argv.includes(f);
const perDay = Number(process.argv[process.argv.indexOf('--per-day') + 1]) || 200;
const file = path.join(os.homedir(), '.config', 'fretgone', 'api-keys.json');
const url = process.env.POSTGRES_URL?.trim();
if (!url) throw new Error('POSTGRES_URL 没有设');
if (what !== 'list' && !/^[a-z0-9-]{2,30}$/.test(name || '')) throw new Error('名字用小写字母、数字、横线');
const sql = postgres(url, { max: 1 });
try {
  if (what === 'make') {
    const [old] = await sql`select 1 from fretgone.funnel_event where flow = 'api_key' and step = ${name} and ref <> ''`;
    if (old) throw new Error(`已经有叫 ${name} 的钥匙，先 off`);
    const key = `fg_${name}_${randomBytes(24).toString('base64url')}`;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const all = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
    fs.writeFileSync(file, JSON.stringify({ ...all, [name]: key }, null, 1), { mode: 0o600 });
    await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('api_key', ${name}, ${createHash('sha256').update(key).digest('hex')}, ${JSON.stringify({ lab: has('--lab'), per_day: perDay })})`;
    console.log(`开好了：${name}，一天 ${perDay} 次。钥匙在 ${file}`);
  } else if (what === 'off') {
    const gone = await sql`update fretgone.funnel_event set ref = '' where flow = 'api_key' and step = ${name} and ref <> '' returning id`;
    console.log(gone.length ? `关掉了：${name}` : `没有叫 ${name} 的钥匙`);
  } else {
    for (const r of await sql`select step, detail, created_at from fretgone.funnel_event where flow = 'api_key' and ref <> '' order by id`) console.log(r.step, r.detail, r.created_at.toISOString().slice(0, 10));
  }
} finally {
  await sql.end();
}
