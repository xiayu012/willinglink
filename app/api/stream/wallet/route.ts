// 用户自己的钱包。POST { visitor, step, … }，每一步见下面。规矩见 lib/stream/wallet/README.md。
import { after, NextResponse } from "next/server";
import {
  type Address,
  getAddress,
  type Hex,
  isAddress,
  isHex,
  size,
} from "viem";
import { look } from "@/lib/stream/credit";
import { paying } from "@/lib/stream/credit/open";
import { CASH_OUT_MIN } from "@/lib/stream/credit/prices";
import { VISITOR } from "@/lib/stream/person";
import {
  canCarry,
  collect,
  makeReady,
  openFace,
  saveAllow,
  savePocket,
  sendOut,
  setup,
  signed,
} from "@/lib/stream/wallet";
import { feesStuck, tellOwner } from "@/lib/stream/wallet/alert";
import { promoAddress } from "@/lib/stream/wallet/promo";
import { elsewhere, finish, moveHome } from "@/lib/stream/wallet/bridge";
import {
  cashOutOrder,
  cashOutUrl,
  isMethod,
  topUpUrl,
} from "@/lib/stream/wallet/topup";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** 一次最多充、最多转这么多美分 */
const MOST = 50_000;
const amount = (v: unknown) =>
  Number.isInteger(v) && (v as number) > 0 && (v as number) <= MOST
    ? (v as number)
    : 0;
const address = (v: unknown): Address | null =>
  typeof v === "string" && isAddress(v) ? getAddress(v) : null;
const hex = (v: unknown, bytes?: number): Hex | null =>
  isHex(v) && (bytes === undefined || size(v) === bytes) ? v : null;

async function answer(
  visitor: string,
  body: Record<string, unknown>,
  request: Request
) {
  const on = setup();
  // 对别人还没开始收钱时，也不悄悄给他们备地址
  if (!(on && paying(visitor))) {
    return { off: true };
  }
  const pocket = address(body.pocket);
  const cents = amount(body.cents);
  const proof = signed(body.signed);
  switch (body.step) {
    // 记下这台设备的小钥匙
    case "pocket": {
      const key = hex(body.publicKey, 64);
      return key
        ? { ...(await savePocket(visitor, key)), company: on.company }
        : null;
    }
    // 他的刷脸钱包；没存过脸就是 null
    case "face": {
      const [face, open] = await Promise.all([openFace(visitor), canCarry()]);
      return { face, open };
    }
    // 他刷脸答应的额度
    case "allow": {
      const [salt, signature] = [hex(body.salt, 32), hex(body.signature)];
      const start = Number(body.start);
      return pocket && cents && salt && signature && Number.isInteger(start)
        ? await saveAllow(visitor, pocket, { cents, start, salt }, signature)
        : null;
    }
    // 充值窗口的地址
    case "topup":
      if (!(await canCarry())) {
        return { off: true };
      }
      return cents && isMethod(body.method)
        ? await topUpUrl(visitor, cents, body.method, request, pocket)
        : null;
    // 公司替付作者的钱从哪个地址出：老板往这里充 USDC（Polygon）。地址本来就公开，不是秘密
    case "promo":
      return { address: await promoAddress() };
    // 提现：开 Coinbase 卖币窗口
    case "sell":
      return await cashOutUrl(
        visitor,
        `${new URL(request.url).origin}/stream?cashout=coinbase`,
        pocket
      );
    // 提现：他在 Coinbase 点了卖，问往哪送多少
    case "sold":
      return { order: await cashOutOrder(visitor, pocket) };
    // 钱到了没有；到了就准备好，以后点一下就能花
    case "ready":
      if (!pocket) {
        return null;
      }
      // 从别的链搬过来、还没收的，顺手收
      await finish(visitor).catch((error) =>
        console.error("[stream/bridge]", (error as Error).message)
      );
      return await makeReady(visitor, pocket);
    // 别的链上有没有他的钱
    case "away":
      return pocket ? { away: await elsewhere(visitor, pocket) } : null;
    // 他签好了：搬回 Polygon
    case "home": {
      const chain = Number(body.chain);
      const units =
        typeof body.units === "string" && /^[0-9]{1,15}$/.test(body.units)
          ? BigInt(body.units)
          : 0n;
      return pocket && proof && units > 0n
        ? await moveHome(visitor, pocket, chain, units, proof)
        : null;
    }
    // 把先收在小钥匙那边的钱收进刷脸钱包
    case "collect":
      return pocket && cents && proof
        ? await collect(visitor, pocket, cents, proof)
        : null;
    // 转到他自己别处的钱包
    case "send": {
      const to = address(body.to);
      if (!(to && cents && proof)) {
        return null;
      }
      // 钱包里的加上送的满 $1 才能提（老板 2026-12-22）；送的本身不在钱包里，提不走
      const money = await look(visitor, [], pocket);
      return money.purse.total + money.gift >= CASH_OUT_MIN
        ? await sendOut(visitor, to, cents, proof, pocket)
        : { ok: false };
    }
    default:
      return null;
  }
}

export async function POST(request: Request) {
  const text = await request.text();
  let body: Record<string, unknown> | null = null;
  try {
    body = text.length > 20_000 ? null : JSON.parse(text);
  } catch {
    // 下面一起按格式不对处理
  }
  const visitor = typeof body?.visitor === "string" ? body.visitor : "";
  if (!(body && VISITOR.test(visitor))) {
    return NextResponse.json({ error: "bad input" }, { status: 400 });
  }
  try {
    const reply = await answer(visitor, body, request);
    return reply
      ? NextResponse.json(reply)
      : NextResponse.json({ error: "bad input" }, { status: 400 });
  } catch (error) {
    console.error(
      "[stream/wallet]",
      body.step,
      (error as { shortMessage?: string }).shortMessage ??
        (error as Error).message
    );
    if (feesStuck(error)) {
      after(() => tellOwner(error));
      return NextResponse.json({ error: "paused" }, { status: 503 });
    }
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
