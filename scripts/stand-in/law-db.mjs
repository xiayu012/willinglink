// 云端没有库连接：把项目资料库里的法条和章程样本装进本机的 Postgres，网站自己的查法条 SQL 原样跑在上面。
//   node scripts/stand-in/law-db.mjs [IL FL …]     不写州就全装（US 联邦法总是带上）。装过再跑一次就重装。
// 资料文件不进仓库（仓库是公开的）。目录默认 /mnt/project-files，换地方用 STAND_IN_FILES。
import { execFileSync, spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { userInfo } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { createGunzip } from 'node:zlib';

const FILES = process.env.STAND_IN_FILES || '/mnt/project-files';
const DIR = '/tmp/stand-in-pg', PORT = process.env.STAND_IN_PG_PORT || '54329', URL_FILE = '/tmp/stand-in-pg.url';
const URL = `postgres://postgres@127.0.0.1:${PORT}/law`;
const root = '/usr/lib/postgresql';
const bin = existsSync(root) ? join(root, execFileSync('ls', [root]).toString().trim().split('\n').sort((a, b) => a - b).at(-1), 'bin') : '';
const tool = (name) => (bin ? join(bin, name) : name);
// Postgres 不许 root 起：root 时换成 postgres 用户。
const asPg = (args) => (userInfo().uid === 0 ? ['runuser', ['-u', 'postgres', '--', ...args]] : [args[0], args.slice(1)]);
const pg = (args, opts) => execFileSync(...asPg(args), { stdio: 'pipe', ...opts });
const psql = (db, sql) => execFileSync(tool('psql'), ['-h', '127.0.0.1', '-p', PORT, '-U', 'postgres', '-d', db, '-v', 'ON_ERROR_STOP=1', '-qtA', '-c', sql], { env: { ...process.env, PGOPTIONS: '-c client_min_messages=warning' } }).toString().trim();

const TABLES = {
  law_passage: { files: ['law-am.jsonl.gz', 'law-nz.jsonl.gz'], cols: ['id', 'state', 'url', 'heads', 'body'] },
  sample_passage: { files: ['samples.jsonl.gz'], cols: ['id', 'state', 'doc', 'name', 'kind', 'url', 'body'] },
};
const missing = Object.values(TABLES).flatMap((t) => t.files).filter((f) => !existsSync(join(FILES, f)));
if (missing.length) { console.error(`missing in ${FILES}: ${missing.join(', ')}`); process.exit(1); }

const began = Date.now();
if (!existsSync(join(DIR, 'PG_VERSION'))) {
  mkdirSync(DIR, { recursive: true });
  if (userInfo().uid === 0) execFileSync('chown', ['postgres', DIR]);
  pg([tool('initdb'), '-D', DIR, '-U', 'postgres', '-A', 'trust', '-E', 'UTF8', '--locale=C.UTF-8'], { cwd: '/tmp' });
}
try { pg([tool('pg_ctl'), '-D', DIR, 'status'], { cwd: '/tmp' }); }
catch { pg([tool('pg_ctl'), '-D', DIR, '-w', '-l', join(DIR, 'log'), '-o', `-p ${PORT} -k /tmp -c listen_addresses=127.0.0.1`, 'start'], { cwd: '/tmp', stdio: 'ignore' }); }
if (!psql('postgres', "select 1 from pg_database where datname = 'law'")) psql('postgres', 'create database law');

const only = new Set(process.argv.slice(2).map((s) => s.toUpperCase()));
const cell = (v) => (v === null || v === undefined ? '\\N' : String(v).replace(/\0/g, '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t'));
for (const [name, { files, cols }] of Object.entries(TABLES)) {
  psql('law', `create schema if not exists fretgone; drop table if exists fretgone.${name}; create table fretgone.${name} (${cols.map((c) => `${c} text`).join(', ')})`);
  const copy = spawn(tool('psql'), ['-h', '127.0.0.1', '-p', PORT, '-U', 'postgres', '-d', 'law', '-v', 'ON_ERROR_STOP=1', '-q', '-c', `\\copy fretgone.${name} (${cols.join(', ')}) from stdin`], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((ok, fail) => copy.on('close', (code) => (code ? fail(new Error(`copy ${name} exit ${code}`)) : ok())));
  for (const file of files) {
    for await (const line of createInterface({ input: createReadStream(join(FILES, file)).pipe(createGunzip()), crlfDelay: Infinity })) {
      if (!line.trim()) continue;
      const row = JSON.parse(line);
      // 章程样本别的州的也要（网站同州几段、外州几段）。
      if (only.size && name === 'law_passage' && row.state !== 'US' && !only.has(row.state)) continue;
      if (!copy.stdin.write(`${cols.map((c) => cell(row[c])).join('\t')}\n`)) await new Promise((r) => copy.stdin.once('drain', r));
    }
  }
  copy.stdin.end();
  await done;
  psql('law', `create index on fretgone.${name} (state); analyze fretgone.${name}`);
  console.log(`${name}: ${psql('law', `select count(*) from fretgone.${name}`)} rows`);
}
writeFileSync(URL_FILE, URL);
console.log(`ready in ${Math.round((Date.now() - began) / 1000)}s: ${URL}`);
