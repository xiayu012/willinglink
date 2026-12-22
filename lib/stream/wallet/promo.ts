import "server-only";

// 用送的钱下载时，公司替下载的人把作者那 $0.10 付了（老板 2026-12-22：当推广）。
// 钱从递单子的那个账户（STREAM_RELAY_KEY 的小账户）出，老板往里充 USDC，充多少最多就亏多少。
// 送的 $1 换个浏览器就能再领，有人可能拿去反复下自己的图：每个作者每天、全站每天都有上限。
import { encodeFunctionData, getAddress } from "viem";
import { db, type Sql } from "../person";
import { setup } from ".";
import { carry, relayAccount } from "./fees";
import { USDC, usdcAbi } from "./shared";

/** 一个作者一天最多拿公司这么多 */
export const PROMO_PER_MAKER = 100;
/** 全站一天最多 */
export const PROMO_ALL = 2000;
/** 同一个网络上，一天最多几个身份让公司替付 */
const PROMO_PER_NET = 2;

/** 公司出推广钱的那个账户：老板往这里充 USDC（Polygon） */
export async function promoAddress() {
  const on = setup();
  if (!on) {
    return null;
  }
  return getAddress(await relayAccount(on.chain, on.key));
}

/** 记下要付、没超上限才记。返回记下的美分，0 是不付。在下载那一单里调用。 */
export async function notePromo(
  t: Sql,
  row: {
    visitor: string;
    id: string;
    maker: string;
    address: string;
    cents: number;
    /** 这次下载的网络（服务器从请求里算的，见 person/lookOf）。看不出来的不付 */
    net: string | null;
  }
) {
  if (row.cents <= 0 || row.maker === row.visitor || !row.net) {
    return 0;
  }
  // 很多人同时下载时，上限要一个一个算，不然大家同时看到“还没满”
  await t`select pg_advisory_xact_lock(hashtext('stream-promo'))`;
  // 防薅（老板 2026-12-22）：正常用户无感，页面不加字。
  // ① 这张图得是信息流真推给过他的：拿着图的编号直接调接口的不算
  // ② 他跟作者在同一个网络上（同一个家、同一台电脑换身份）不算
  // ③ 同一个网络上，今天已经有两个身份让公司替付过了，再来的不算
  // 网络是服务器这次从请求里算的，不靠他自己报
  const [check] = await t<{ served: boolean; same: boolean; others: number }[]>`
    select
      exists (select 1 from stream.served
        where visitor = ${row.visitor} and artifact_id = ${row.id} and fed) as served,
      exists (select 1 from stream.trace where visitor = ${row.maker} and net = ${row.net})
        or exists (select 1 from stream.promo where visitor = ${row.maker} and net = ${row.net})
        as same,
      (select count(distinct visitor)::int from stream.promo
        where net = ${row.net} and visitor <> ${row.visitor}
          and created_at > now() - interval '1 day') as others`;
  if (!check.served || check.same || check.others >= PROMO_PER_NET) {
    return 0;
  }
  const [used] = await t<{ mine: number; all: number }[]>`
    select coalesce(sum(cents) filter (where maker = ${row.maker}), 0)::int as mine,
      coalesce(sum(cents), 0)::int as all
    from stream.promo where created_at > now() - interval '1 day'`;
  if (
    used.mine + row.cents > PROMO_PER_MAKER ||
    used.all + row.cents > PROMO_ALL
  ) {
    return 0;
  }
  const done =
    await t`insert into stream.promo (visitor, artifact_id, maker, address, cents, net)
    values (${row.visitor}, ${row.id}, ${row.maker}, ${row.address}, ${row.cents}, ${row.net})
    on conflict do nothing returning cents`;
  return done.length ? row.cents : 0;
}

/** 真的付出去。没成就记 failed，不再试：钱是公司的，不欠谁。 */
export async function payPromo(visitor: string, id: string) {
  const on = setup();
  const sql = db();
  try {
    const [row] = await sql<{ address: string; cents: number }[]>`
      select address, cents from stream.promo
      where visitor = ${visitor} and artifact_id = ${id} and tx is null`;
    if (!(on && row)) {
      return;
    }
    const hash = await carry(on.chain, on.key, {
      to: USDC,
      data: encodeFunctionData({
        abi: usdcAbi,
        functionName: "transfer",
        args: [getAddress(row.address), BigInt(row.cents) * 10_000n],
      }),
    }).catch((error) => {
      console.error("[stream/promo]", id, (error as Error).message);
      return null;
    });
    await sql`update stream.promo set tx = ${hash ?? "failed"}
      where visitor = ${visitor} and artifact_id = ${id}`;
  } finally {
    await sql.end();
  }
}
