import "server-only";

// 数字和付费下载。规矩见 README.md；真钱那部分见 ../wallet/README.md。
import type { Address } from "viem";
import { db, type Sql } from "../person";
import {
  EMPTY,
  faceOf,
  needsAddress,
  pay,
  payeesOf,
  pocketOf,
  type Purse,
  purseOf,
  SENDING,
  type Signed,
  spend,
} from "../wallet";
import { notePromo, payPromo } from "../wallet/promo";
import { paying } from "./open";
import { CREATOR_FEE, GIFT, LINK_FEE, SCENE_FEE, split } from "./prices";

/** 同一个人的扣钱一件一件来：连点两下、开两个窗口，也不会扣两次或扣成负的。用在事务里。 */
const oneAtATime = (sql: Sql, visitor: string) =>
  sql`select pg_advisory_xact_lock(hashtextextended(${`credit:${visitor}`}, 0))`;

/**
 * 送的还剩多少，从下载和场记板的记录里算。
 * 场记板的只算画成的和正在画的，被看图检查撤下的不算（老板 2026-12-26；人放回来就又算）；刚记下、还没排上队的先占着，30 秒没排上就不算。
 */
async function giftOf(sql: Sql, visitor: string): Promise<number> {
  const [row] = await sql<{ spent: number }[]>`
    select (
      (select coalesce(sum(gift_cents), 0) from stream.download where visitor = ${visitor})
      + (select coalesce(sum(s.gift_cents), 0) from stream.scene s
        left join stream.job j on j.artifact_id = s.id
        where s.visitor = ${visitor}
          and not exists (select 1 from stream.moderation m
            join stream.report r on r.artifact_id = m.artifact_id and r.visitor = 'check'
            where m.artifact_id = s.id and m.hidden_at is not null)
          and (j.status in ('queued', 'running', 'done')
          or (j.id is null and s.created_at > now() - interval '30 seconds')))
    )::int as spent`;
  return Math.max(0, GIFT - row.spent);
}

type Work = {
  id: string;
  /** 用场记板做它的人 */
  maker: string | null;
  published: boolean;
  /** 他有收钱的地址。没有就只收连接费 */
  payable: boolean;
  had: boolean;
};

/** 撤下来的、没有图的不在结果里。 */
const works = (sql: Sql, visitor: string, ids: string[]) =>
  sql<Work[]>`
    select a.id::text, s.visitor as maker, s.published_at is not null as published,
      exists (select 1 from stream.wallet w where w.visitor = s.visitor) as payable,
      exists (select 1 from stream.download d
        where d.visitor = ${visitor} and d.artifact_id = a.id) as had
    from stream.artifact a
    join stream.image i on i.artifact_id = a.id
    left join stream.scene s on s.id = a.id
    where a.id = any(${ids}::uuid[])
      and not exists (select 1 from stream.moderation m
        where m.artifact_id = a.id and m.hidden_at is not null)`;

function costOf(work: Work, visitor: string): number {
  if (work.had || work.maker === visitor) {
    return 0;
  }
  return LINK_FEE + (work.maker && work.payable ? CREATOR_FEE : 0);
}

export type Money = {
  /** 页面上那一个数字：送的加上他自己的 */
  left: number;
  gift: number;
  purse: Purse;
};
async function moneyOf(
  sql: Sql,
  visitor: string,
  pocket: string | null
): Promise<Money> {
  const gift = await giftOf(sql, visitor);
  // 链上一时问不到，送的照样能花
  const purse = await purseOf(sql, visitor, pocket).catch((error) => {
    console.error("[stream/wallet] balance", (error as Error).name);
    return EMPTY;
  });
  return { left: gift + purse.total, gift, purse };
}

/** 他还剩多少，这几张各要多少、有创作者的付到哪；他自己的作品一共赚了多少。 */
export async function look(
  visitor: string,
  ids: string[],
  pocket: string | null = null
) {
  const sql = db();
  try {
    const money = await moneyOf(sql, visitor, pocket);
    const found = ids.length > 0 ? await works(sql, visitor, ids) : [];
    const to = await payeesOf(sql, [
      ...new Set(found.flatMap((w) => (w.maker ? [w.maker] : []))),
    ]);
    const [earned] = await sql<{ cents: number }[]>`
      select (
        (select coalesce(sum(d.creator_cents), 0) from stream.scene s
          join stream.download d on d.artifact_id = s.id
          where s.visitor = ${visitor} and d.creator_cents > 0)
        + (select coalesce(sum(cents), 0) from stream.promo
          where maker = ${visitor} and tx is distinct from 'failed')
      )::int as cents`;
    return {
      ...money,
      earned: earned.cents,
      face: Boolean(await faceOf(sql, visitor)),
      needsAddress: await needsAddress(sql, visitor),
      costs: Object.fromEntries(found.map((w) => [w.id, costOf(w, visitor)])),
      makers: Object.fromEntries(
        found.flatMap((w) => {
          const address = w.maker && to.get(w.maker);
          return address ? [[w.id, address]] : [];
        })
      ) as Record<string, Address>,
    };
  } finally {
    await sql.end();
  }
}

export type Reply = Money & {
  /**
   * ok：给他存；short：不够；price：跟他看到的价钱不一样，没扣；gone：没有这张了；
   * sign：钱够，要他的设备签个字再来（不用刷脸，他感觉不到）
   */
  state: "ok" | "short" | "price" | "gone" | "sign";
  cents: number;
  /** 这张的创作者收钱的地址 */
  maker?: Address;
};
/** 他的设备签好的付款 */
export type Proof = { pocket: string; signed: Signed };

/** 回答他以后再做的事 */
type Later = (work: () => Promise<void>) => void;

/** 他点了下载。shown 是按钮上写的价钱：真要的比这个多，就不扣，先告诉他。 */
export async function download(
  visitor: string,
  id: string,
  shown: number,
  pocket: string | null = null,
  proof: Signed | null = null,
  later: Later = (work) => void work(),
  /** 这次请求的网络（打乱过的 IP 前半段），公司替付作者时防薅用 */
  net: string | null = null
): Promise<Reply> {
  const sql = db();
  let send: (() => Promise<string>) | null = null;
  let promo = 0;
  try {
    const reply = (await sql.begin(async (tx) => {
      const t = tx as unknown as Sql;
      await oneAtATime(t, visitor);
      const [work] = await works(t, visitor, [id]);
      const cents = work ? costOf(work, visitor) : 0;
      const gift = await giftOf(t, visitor);
      // 送的够用就不用去问链上
      const money: Money =
        cents <= gift && !proof
          ? { left: gift, gift, purse: EMPTY }
          : await moneyOf(t, visitor, pocket);
      const reply = (state: Reply["state"], more = {}) => ({
        ...money,
        state,
        cents,
        ...more,
      });
      // 别人没发布的不给；收回去了、但他下载过的，还给。
      if (
        !work ||
        (work.maker && work.maker !== visitor && !work.published && !work.had)
      ) {
        return reply("gone");
      }
      if (cents === 0) {
        return reply("ok");
      }
      if (cents > shown) {
        return reply("price");
      }
      const maker = work.maker
        ? (await payeesOf(t, [work.maker])).get(work.maker)
        : undefined;
      const part = split(cents, gift, Boolean(maker));
      if (part.paid > money.purse.ready) {
        return reply("short");
      }
      if (part.paid > 0 && !(proof && pocket)) {
        return reply("sign", { maker });
      }
      // 图拿到了、钱却一再没付成（比如签完马上把钱转走）：先不再给（2026-12-22 审查）
      if (part.paid > 0) {
        const [failed] = await t<{ n: number }[]>`
          select count(*)::int as n from stream.download
          where visitor = ${visitor} and tx = 'failed' and cents > gift_cents
            and created_at > now() - interval '1 day'`;
        if (failed.n >= 2) {
          throw new Error("earlier payments failed");
        }
      }
      await t`insert into stream.download (visitor, artifact_id, cents, gift_cents, creator_cents)
        values (${visitor}, ${id}, ${cents}, ${part.free}, ${part.theirs})`;
      // 作者那份有一部分是用送的钱付的：公司替他补上（老板 2026-12-22，当推广）
      if (work.maker && maker && part.theirs < CREATOR_FEE) {
        promo = await notePromo(t, {
          visitor,
          id,
          maker: work.maker,
          address: maker,
          cents: CREATOR_FEE - part.theirs,
          net,
        });
      }
      if (part.paid > 0 && proof && pocket) {
        const from = await pocketOf(t, visitor, pocket);
        if (!from) {
          throw new Error("no such wallet");
        }
        // 一张签字只能买一次（2026-12-22 审查）
        await spend(t, from.address, proof.nonce);
        // 没送成就抛错，上面那一行跟着作废。
        send = await pay(t, from, maker ?? null, part, proof);
        await t`update stream.download set tx = ${SENDING}
          where visitor = ${visitor} and artifact_id = ${id}`;
      }
      const spent = { gift: gift - part.free, purse: { ...money.purse } };
      spent.purse.total -= part.paid;
      spent.purse.inside -= part.paid;
      spent.purse.ready -= part.paid;
      return reply("ok", { ...spent, left: money.left - cents, maker });
    })) as Reply;
    if (send) {
      const go = send;
      later(() => finish(visitor, id, go));
    }
    if (promo > 0) {
      later(() => payPromo(visitor, id));
    }
    return reply;
  } finally {
    await sql.end();
  }
}

/** 把付款送上链。两次都不成就记下来，不找他要：图他已经拿到了，创作者那份也没有假装付过。 */
async function finish(
  visitor: string,
  id: string,
  send: () => Promise<string>
) {
  let hash: string | null = null;
  for (let turn = 0; turn < 2 && !hash; turn++) {
    hash = await send().catch((error) => {
      console.error("[stream/pay]", id, (error as Error).message);
      return null;
    });
  }
  const sql = db();
  try {
    await sql`update stream.download set tx = ${hash ?? "failed"},
        creator_cents = case when ${hash !== null} then creator_cents else 0 end
      where visitor = ${visitor} and artifact_id = ${id}`;
  } finally {
    await sql.end();
  }
}

/** 画一张要从哪边出钱：short 是不够，sign 是要他的设备先签字。 */
export async function sceneCost(
  visitor: string,
  pocket: string | null,
  proof: Signed | null
): Promise<"ok" | "short" | "sign"> {
  if (!paying(visitor)) {
    return "ok";
  }
  const sql = db();
  try {
    const gift = await giftOf(sql, visitor);
    const { paid } = split(SCENE_FEE, gift, false);
    if (paid === 0) {
      return "ok";
    }
    if ((await purseOf(sql, visitor, pocket)).ready < paid) {
      return "short";
    }
    return proof ? "ok" : "sign";
  } finally {
    await sql.end();
  }
}

/**
 * 记下他要画的这一张，连同价钱。不够就不记，返回 false。
 * 从他钱包出的那部分先只收下签好的单子，画成了才送出去（settleScene），没画成就作废。
 */
export async function chargeScene(
  scene: {
    id: string;
    visitor: string;
    source: string | null;
    words: string;
    about: "this" | "new";
  },
  proof: Proof | null = null
): Promise<boolean> {
  const sql = db();
  try {
    if (!paying(scene.visitor)) {
      await sql`insert into stream.scene ${sql(scene, "id", "visitor", "source", "words", "about")}
        on conflict (id) do nothing`;
      return true;
    }
    return await sql.begin(async (tx) => {
      const t = tx as unknown as Sql;
      await oneAtATime(t, scene.visitor);
      const { free, paid } = split(
        SCENE_FEE,
        await giftOf(t, scene.visitor),
        false
      );
      if (
        paid > 0 &&
        !(
          proof && (await purseOf(t, scene.visitor, proof.pocket)).ready >= paid
        )
      ) {
        return false;
      }
      if (paid > 0 && proof) {
        // 先空跑一遍：签字是真的、钱够，才开始画（2026-12-22 审查：以前随便一串都收）
        const from = await pocketOf(t, scene.visitor, proof.pocket);
        if (!from) {
          return false;
        }
        try {
          await spend(t, from.address, proof.signed.nonce);
          await pay(t, from, null, { theirs: 0, ours: paid }, proof.signed);
        } catch {
          return false;
        }
      }
      const row = { ...scene, cents: SCENE_FEE, gift_cents: free };
      await t`insert into stream.scene ${t(row, "id", "visitor", "source", "words", "about", "cents", "gift_cents")}
        on conflict (id) do nothing`;
      if (paid > 0) {
        await t`update stream.scene set pay = ${t.json({ ...proof, paid } as never)} where id = ${scene.id}`;
      }
      return true;
    });
  } finally {
    await sql.end();
  }
}

/** 画成了、没被看图检查撤下：把他签好的单子送出去。送不成就当送他的，不找他要。 */
export async function settleScene(id: string) {
  const sql = db();
  try {
    await sql.begin(async (tx) => {
      const t = tx as unknown as Sql;
      const [row] = await t<
        { visitor: string; pay: Proof & { paid: number } }[]
      >`select visitor, pay from stream.scene
        where id = ${id} and pay is not null and tx is null for update`;
      const from = row && (await pocketOf(t, row.visitor, row.pay.pocket));
      if (!from) {
        return;
      }
      const send = await pay(
        t,
        from,
        null,
        { theirs: 0, ours: row.pay.paid },
        row.pay.signed
      );
      await t`update stream.scene set tx = ${await send()} where id = ${id}`;
    });
  } finally {
    await sql.end();
  }
}
