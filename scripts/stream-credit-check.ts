// 数字和付费下载的检查（lib/stream/credit）。只许连本机的临时库，会写假数据。
//   POSTGRES_URL=postgres://postgres@127.0.0.1:54390/postgres npx tsx --conditions=react-server scripts/stream-credit-check.ts
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { chargeScene, download, look, type Reply, sceneCost } from "../lib/stream/credit";
import { db, keptBy, merge } from "../lib/stream/person";

const host = new URL(process.env.POSTGRES_URL ?? "postgres://none").hostname;
if (!["127.0.0.1", "localhost"].includes(host)) {
  throw new Error("只能连本机的临时库");
}

process.env.STREAM_PAY = "everyone";
const sql = db();
const who = () => `claude-${randomUUID().slice(0, 12)}`;

/** 一张画好的图；maker 是用场记板做它的人 */
async function picture(maker?: string, published = true) {
  const id = randomUUID();
  await sql`insert into stream.artifact (id, factory, genome, owner, arm)
    values (${id}, 'latent-v1', '{}'::jsonb, ${maker ?? "claude-stock"}, 'control')`;
  await sql`insert into stream.image (artifact_id, bytes, mime) values (${id}, ''::bytea, 'image/webp')`;
  if (maker) {
    await sql`insert into stream.wallet (address, visitor, kind, public_key)
      values (${randomUUID()}, ${maker}, 'pocket', '0x')`;
    await sql`insert into stream.scene (id, visitor, words, about, published_at)
      values (${id}, ${maker}, 'x', 'new', ${published ? new Date() : null})`;
  }
  return id;
}
/** 用场记板要一张，单子走到 status */
async function draw(visitor: string, status: string | null) {
  const id = randomUUID();
  const ok = await chargeScene({ id, visitor, source: null, words: "x", about: "new" });
  if (ok && status) {
    await sql`insert into stream.artifact (id, factory, genome, owner, arm)
      values (${id}, 'latent-v1', '{}'::jsonb, ${visitor}, 'mine')`;
    await sql`insert into stream.job (artifact_id, visitor, status) values (${id}, ${visitor}, ${status})`;
  }
  return { id, ok };
}
/** 只看跟钱有关的三样 */
const say = ({ state, left, cents }: Reply) => ({ state, left, cents });
const left = async (v: string) => (await look(v, [])).left;

const checks: [string, () => Promise<void>][] = [
  ["一来 1.00，价钱 0.10 / 0.20，下载过的不再收", async () => {
    const [me, maker] = [who(), who()];
    const [plain, made] = [await picture(), await picture(maker)];
    const first = await look(me, [plain, made]);
    assert.equal(first.left, 100);
    assert.deepEqual(first.costs, { [plain]: 10, [made]: 20 });
    assert.deepEqual(say(await download(me, plain, 10)), { state: "ok", left: 90, cents: 10 });
    assert.deepEqual(say(await download(me, plain, 0)), { state: "ok", left: 90, cents: 0 });
    assert.deepEqual(say(await download(me, made, 20)), { state: "ok", left: 70, cents: 20 });
    const [row] = await sql`select creator_cents, gift_cents from stream.download where artifact_id = ${made}`;
    assert.deepEqual({ ...row }, { creator_cents: 0, gift_cents: 20 });
    assert.equal(await left(maker), 100);
  }],
  ["没对他开始收钱：场记板照旧，不扣也不记价", async () => {
    process.env.STREAM_PAY = "somebody-else";
    const me = who();
    await draw(me, "done");
    process.env.STREAM_PAY = "everyone";
    assert.equal(await left(me), 100);
  }],
  ["创作者没有收钱的地址，只收连接费", async () => {
    const maker = who();
    const made = await picture(maker);
    await sql`delete from stream.wallet where visitor = ${maker}`;
    assert.equal((await download(who(), made, 10)).left, 90);
  }],
  ["按钮上写少了不扣，先告诉他", async () => {
    const me = who();
    const made = await picture(who());
    assert.deepEqual(say(await download(me, made, 10)), { state: "price", left: 100, cents: 20 });
    assert.equal(await left(me), 100);
  }],
  ["自己做的不收；别人没发布的、撤下来的不给", async () => {
    const [me, other] = [who(), who()];
    const mine = await picture(me, false);
    assert.equal((await download(me, mine, 0)).state, "ok");
    assert.equal((await download(other, mine, 20)).state, "gone");
    assert.equal((await download(me, randomUUID(), 10)).state, "gone");
    const down = await picture();
    await sql`insert into stream.moderation (artifact_id, reason, hidden_at) values (${down}, 'sexual', now())`;
    assert.equal((await download(me, down, 10)).state, "gone");
    assert.equal(await left(me), 100);
  }],
  ["连点很多下只扣一次；同时点很多张不会扣成负的", async () => {
    const me = who();
    const one = await picture();
    await Promise.all(Array.from({ length: 6 }, () => download(me, one, 10)));
    assert.equal(await left(me), 90);
    const many = await Promise.all(Array.from({ length: 12 }, () => picture()));
    const got = await Promise.all(many.map((id) => download(me, id, 10)));
    assert.equal(got.filter((r) => r.state === "ok").length, 9);
    assert.equal(got.filter((r) => r.state === "short").length, 3);
    assert.equal(await left(me), 0);
  }],
  ["场记板 0.08：画成和在画的扣，没画成、被挤掉的退，以前画的不算", async () => {
    const me = who();
    await draw(me, "done");
    await draw(me, "queued");
    assert.equal(await left(me), 84);
    await draw(me, "failed");
    await draw(me, "dropped");
    assert.equal(await left(me), 84);
    const { id } = await draw(me, null);
    assert.equal(await left(me), 76);
    await sql`update stream.scene set created_at = now() - interval '1 minute' where id = ${id}`;
    assert.equal(await left(me), 84);
    await picture(me);
    assert.equal(await left(me), 84);
  }],
  ["画完当场被看图检查撤下的不扣；被人举报撤下的照扣；人放回来的又算", async () => {
    const me = who();
    const { id } = await draw(me, "done");
    const other = await draw(me, "done");
    assert.equal(await left(me), 84);
    for (const [work, by] of [[id, "check"], [other.id, who()]]) {
      await sql`insert into stream.report (artifact_id, visitor, reason, hid) values (${work}, ${by}, 'minor', true)`;
      await sql`insert into stream.moderation (artifact_id, reason, hidden_at) values (${work}, 'minor', now())`;
    }
    assert.equal(await left(me), 92);
    await sql`update stream.moderation set decision = 'restored', hidden_at = null where artifact_id = ${id}`;
    assert.equal(await left(me), 84);
  }],
  ["同时要画很多张，最多画 12 张", async () => {
    const me = who();
    const all = await Promise.all(Array.from({ length: 15 }, () => draw(me, "queued")));
    assert.equal(all.filter((s) => s.ok).length, 12);
    assert.equal(await left(me), 4);
    assert.equal(await sceneCost(me, null, null), "short");
  }],
  ["换设备认出来：下载过的跟着走，两边都下过的只算一次，不会是负的", async () => {
    const [old, now] = [who(), who()];
    const [both, only] = [await picture(), await picture()];
    await download(old, both, 10);
    await download(now, both, 10);
    await download(now, only, 10);
    await merge(sql, now, old, "quiz");
    const after = await look(old, [both, only]);
    assert.equal(after.left, 80);
    assert.deepEqual(after.costs, { [both]: 0, [only]: 0 });
    assert.equal(await left(now), 100);
    const [a, b] = [who(), who()];
    for (const v of [a, b]) {
      for (let k = 0; k < 7; k++) {
        await download(v, await picture(), 10);
      }
    }
    await merge(sql, a, b, "passkey");
    assert.equal(await left(b), 0);
    assert.equal((await download(b, await picture(), 10)).state, "short");
    await keptBy(sql, b);
  }],
];

async function main() {
  let bad = 0;
  for (const [name, run] of checks) {
    try {
      await run();
      console.log("✓", name);
    } catch (error) {
      bad += 1;
      console.log("✗", name, "\n", error);
    }
  }
  await sql.end();
  process.exit(bad ? 1 : 0);
}
main();
