"use client";

// 数字和付费下载在浏览器这边的部分。规矩见 lib/stream/credit/README.md。
import { useCallback, useEffect, useRef, useState } from "react";
import type { look, Reply } from "@/lib/stream/credit";
import { SCENE_FEE, split } from "@/lib/stream/credit/prices";
import type { FeedItem } from "@/lib/stream/feed-item";
import type { Signed } from "@/lib/stream/wallet";
import type { Away, Face } from "./wallet";

type Look = Awaited<ReturnType<typeof look>>;
export type Money = Pick<Look, "left" | "gift" | "purse" | "earned" | "face">;
type Payee = { to: `0x${string}`; cents: number };

/** 钱包那部分代码用到才加载 */
export const wallet = () => import("./wallet");

/** 最近一次服务器说“付款暂停”的时间 */
let pausedAt = 0;
const paused = () => Date.now() - pausedAt < 5000;

async function post<T>(body: object): Promise<T | null> {
  try {
    const res = await fetch("/api/stream/credit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.status === 503) {
      // 垫网费的那边停了：别再重试，告诉他钱没动
      const said = await res.json().catch(() => null);
      if (said?.error === "paused") {
        pausedAt = Date.now();
      }
    }
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/** 这台设备有小钥匙时才去加载钱包代码；大多数人没有，刷图不受影响。 */
async function pocketAddress() {
  try {
    const all = await indexedDB.databases?.();
    if (all && !all.some((d) => d.name === "wl-wallet")) {
      return;
    }
    return (await (await wallet()).myPocket())?.address;
  } catch {
    return;
  }
}
async function sign(payees: Payee[]): Promise<Signed | null> {
  try {
    return await (await wallet()).signPayment(payees);
  } catch {
    return null;
  }
}
async function toCompany(cents: number): Promise<Payee[]> {
  const to = (await (await wallet()).myPocket())?.company;
  return to && cents > 0 ? [{ to, cents }] : [];
}

/** 他还剩多少，眼前和后面这些图各要多少。items 是信息流，index 是看到第几张。 */
export function useCredit(
  visitor: () => string,
  items: FeedItem[],
  index: number
) {
  const [money, setMoney] = useState<Money | null>(null);
  const [costs, setCosts] = useState<ReadonlyMap<string, number>>(new Map());
  /** 加一次就重新问一遍。0 是还没弄清他是谁，先不问 */
  const [round, setRound] = useState(0);
  const roundRef = useRef(0);
  const costsRef = useRef(costs);
  const makersRef = useRef(new Map<string, `0x${string}`>());
  const moneyRef = useRef<Money | null>(null);
  /** 还没对他开始收钱：没有数字、没有价钱，下载照旧免费 */
  const offRef = useRef(true);
  const registeringRef = useRef(false);
  const gatheringRef = useRef(false);
  /** 收完钱再问一次还剩多少（ask 自己里面用） */
  const askRef = useRef<(ids: string[]) => Promise<void>>(async () => {});
  /** 这台设备的小钥匙钱包，在别的链上看过没有 */
  const gatheredRef = useRef("");
  /** 这一轮问过了没有：没开始收钱的人问一次就够，不用一直问 */
  const askedRef = useRef(0);
  const keepMoney = useCallback((now: Partial<Money>) => {
    const { left, gift, purse, earned, face } = {
      ...moneyRef.current,
      ...now,
    } as Money;
    moneyRef.current = { left, gift, purse, earned, face };
    setMoney(moneyRef.current);
  }, []);
  const learn = useCallback((id: string, cents: number) => {
    costsRef.current = new Map(costsRef.current).set(id, cents);
    setCosts(costsRef.current);
  }, []);

  /** 弄清他是谁了，或者认出是老用户换了编号：以前问到的都不算，重新问。 */
  const restart = useCallback(() => {
    roundRef.current += 1;
    costsRef.current = new Map();
    setCosts(costsRef.current);
    setRound(roundRef.current);
  }, []);

  const ask = useCallback(
    async (ids: string[]) => {
      const now = roundRef.current;
      const reply = await post<Look & { off?: boolean }>({
        visitor: visitor(),
        pocket: await pocketAddress(),
        ids,
      });
      if (!reply || now !== roundRef.current) {
        return;
      }
      offRef.current = Boolean(reply.off);
      if (reply.off) {
        return;
      }
      keepMoney(reply);
      if (reply.purse.unregistered && !registeringRef.current) {
        // 钱到的时候他不在这一页：悄悄替他登记好，再问一次还剩多少
        registeringRef.current = true;
        wallet()
          .then(async (kit) =>
            kit.call({
              visitor: visitor(),
              step: "ready",
              pocket: await pocketAddress(),
            })
          )
          .finally(() => {
            registeringRef.current = false;
          });
      }
      const pocket = await pocketAddress();
      if (
        pocket &&
        !gatheringRef.current &&
        (reply.purse.waiting > 0 || gatheredRef.current !== pocket)
      ) {
        // 他转钱时不在这一页：别的链上来的先搬回 Polygon，到了小钥匙钱包的收进刷脸钱包。不用他点。
        // 别的链每次打开页面看一回就够；小钥匙钱包里有钱就收
        gatheringRef.current = true;
        gatheredRef.current = pocket;
        wallet()
          .then(async (kit) => {
            const away = await kit.call<{ away?: Away[] }>({
              visitor: visitor(),
              step: "away",
              pocket,
            });
            for (const one of away?.away ?? []) {
              await kit.moveHome(visitor(), one).catch(() => false);
            }
            if (reply.face && reply.purse.waiting > 0) {
              const found = await kit.call<{ face?: Face | null }>({
                visitor: visitor(),
                step: "face",
              });
              if (found?.face) {
                await kit.collect(visitor(), found.face, reply.purse.waiting);
              }
            }
            if (away?.away?.length || reply.purse.waiting > 0) {
              await askRef.current([]);
            }
          })
          .catch(() => null)
          .finally(() => {
            gatheringRef.current = false;
          });
      }
      if (reply.needsAddress) {
        // 以前发布过图的创作者：悄悄补一个收钱的地址
        wallet()
          .then((kit) => kit.ensurePocket(visitor()))
          .catch(() => null);
      }
      for (const [id, to] of Object.entries(reply.makers)) {
        makersRef.current.set(id, to);
      }
      if (ids.length > 0) {
        costsRef.current = new Map([
          ...costsRef.current,
          ...Object.entries(reply.costs),
        ]);
        setCosts(costsRef.current);
      }
    },
    [visitor, keepMoney]
  );
  askRef.current = ask;
  /** 只再问一次还剩多少 */
  const refresh = useCallback(async () => {
    if (roundRef.current > 0 && !offRef.current) {
      await ask([]);
    }
  }, [ask]);

  // 图是一张张排进来的，攒一小会儿一起问；滑到之前就问好，按钮上不会看到价钱跳出来。
  useEffect(() => {
    if (round === 0) {
      return;
    }
    const timer = window.setTimeout(() => {
      const ids = items
        .slice(Math.max(0, index - 5), index + 40)
        .filter((i) => !i.local && !costsRef.current.has(i.id))
        .map((i) => i.id);
      if (ids.length > 0 && !(offRef.current && askedRef.current === round)) {
        askedRef.current = round;
        ask([...new Set(ids)]);
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [items, index, round, ask]);

  /** 点了下载。没问成是 null，没扣钱。钱包里出的那部分，小钥匙当场签好一起交上去。 */
  const pay = useCallback(
    async (
      id: string
    ): Promise<
      Pick<Reply, "state" | "cents"> | { state: "paused"; cents: number } | null
    > => {
      if (offRef.current) {
        return { state: "ok", cents: 0 };
      }
      const shown = costsRef.current.get(id) ?? 0;
      let gift = moneyRef.current?.gift ?? 0;
      let maker = makersRef.current.get(id);
      const pocket = await pocketAddress();
      let reply: Reply | null = null;
      for (let turn = 0; turn < 3; turn++) {
        const part = split(shown, gift, Boolean(maker));
        const proof =
          pocket && part.paid > 0
            ? await sign([
                ...(maker && part.theirs > 0
                  ? [{ to: maker, cents: part.theirs }]
                  : []),
                ...(await toCompany(part.ours)),
              ])
            : null;
        reply = await post<Reply>({
          visitor: visitor(),
          id,
          shown,
          pocket,
          signed: proof ?? undefined,
        });
        if (!reply && paused()) {
          return { state: "paused", cents: 0 };
        }
        if (!reply && proof) {
          // 我们这边记的剩多少可能旧了，签的数对不上：先问清楚再签一次。
          const now = await post<Look>({
            visitor: visitor(),
            pocket,
            ids: [id],
          });
          gift = now?.gift ?? gift;
          maker = now?.makers[id] ?? undefined;
          continue;
        }
        if (reply?.state !== "sign") {
          break;
        }
        gift = reply.gift;
        maker = reply.maker;
      }
      if (reply?.state === "sign") {
        reply = null;
      }
      if (reply) {
        // 送的就够用时，服务器没去问链上，钱包那部分照旧
        const purse = reply.purse.total > 0 ? reply.purse : null;
        keepMoney({
          gift: reply.gift,
          left:
            reply.gift +
            (purse ?? moneyRef.current?.purse ?? reply.purse).total,
          ...(purse ? { purse } : {}),
        });
        if (reply.state !== "gone") {
          learn(id, reply.state === "ok" ? 0 : reply.cents);
        }
      }
      return reply;
    },
    [visitor, learn, keepMoney]
  );

  /** 场记板画一张：送的不够时，小钥匙签一张单子，画成了才送出去。 */
  const signScene = useCallback(async () => {
    if (offRef.current) {
      return {};
    }
    const { paid } = split(SCENE_FEE, moneyRef.current?.gift ?? 0, false);
    const pocket = await pocketAddress();
    return {
      pocket,
      signed:
        pocket && paid > 0
          ? ((await sign(await toCompany(paid))) ?? undefined)
          : undefined,
    };
  }, []);

  return { money, costs, pay, signScene, refresh, restart };
}
