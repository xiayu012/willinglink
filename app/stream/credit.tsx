"use client";

// 数字和付费下载在浏览器这边的部分。规矩见 lib/stream/credit/README.md。
import { useCallback, useEffect, useRef, useState } from "react";
import type { Reply } from "@/lib/stream/credit";
import type { FeedItem } from "@/lib/stream/feed-item";

async function post<T>(body: object): Promise<T | null> {
  try {
    const res = await fetch("/api/stream/credit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/** 他还剩多少，眼前和后面这些图各要多少。items 是信息流，index 是看到第几张。 */
export function useCredit(
  visitor: () => string,
  items: FeedItem[],
  index: number
) {
  const [left, setLeft] = useState<number | null>(null);
  const [costs, setCosts] = useState<ReadonlyMap<string, number>>(new Map());
  /** 加一次就重新问一遍。0 是还没弄清他是谁，先不问 */
  const [round, setRound] = useState(0);
  const roundRef = useRef(0);
  const costsRef = useRef(costs);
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
      const reply = await post<{ left: number; costs: Record<string, number> }>(
        { visitor: visitor(), ids }
      );
      if (!reply || now !== roundRef.current) {
        return;
      }
      setLeft(reply.left);
      if (ids.length > 0) {
        costsRef.current = new Map([
          ...costsRef.current,
          ...Object.entries(reply.costs),
        ]);
        setCosts(costsRef.current);
      }
    },
    [visitor]
  );
  /** 只再问一次还剩多少 */
  const refresh = useCallback(() => {
    if (roundRef.current > 0) {
      ask([]);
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
      if (ids.length > 0) {
        ask([...new Set(ids)]);
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [items, index, round, ask]);

  /** 点了下载。没问成是 null，没扣钱。 */
  const pay = useCallback(
    async (id: string): Promise<Reply | null> => {
      const reply = await post<Reply>({
        visitor: visitor(),
        id,
        shown: costsRef.current.get(id) ?? 0,
      });
      if (reply) {
        setLeft(reply.left);
        if (reply.state !== "gone") {
          learn(id, reply.state === "ok" ? 0 : reply.cents);
        }
      }
      return reply;
    },
    [visitor, learn]
  );

  return { left, costs, pay, refresh, restart };
}
