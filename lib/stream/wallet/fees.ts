import "server-only";

// 把一笔交易送到链上，网费由 Pimlico 垫、每月从公司信用卡扣（老板 2026-12-21），我们不用备 POL。
// 送的人是我们自己的一个小账户（STREAM_RELAY_KEY 管着，里面没有钱）：它只负责“递单子”，
// 用户的付款早就由用户自己签好了，它改不了。
import {
  type Address,
  encodeFunctionData,
  type Hex,
  type Log,
  parseAbi,
  type PublicClient,
  toHex,
} from "viem";
import { getUserOperationHash } from "viem/account-abstraction";
import { privateKeyToAccount } from "viem/accounts";
import { CHAIN_ID } from "./shared";

/** 递单子的账户用的是官方样板 SimpleAccount v0.7 */
const FACTORY: Address = "0x91E60e0613810449d098b0b5Ec8b51A0FE8c8985";
const ENTRY: Address = "0x0000000071727De22E5E9d8BAf0edAc6f37da032";
const factoryAbi = parseAbi([
  "function getAddress(address owner, uint256 salt) view returns (address)",
  "function createAccount(address owner, uint256 salt) returns (address)",
]);
const accountAbi = parseAbi([
  "function execute(address to, uint256 value, bytes data)",
]);
/** 样子对就行的假签名，只用来估价 */
const DUMMY: Hex = `0x${"f".repeat(31)}${"0".repeat(31)}${"0".repeat(2)}7${"a".repeat(63)}1c`;

const url = (at: number) => {
  // 本机测试时换成假的
  const fake =
    process.env.NODE_ENV !== "production" && process.env.STREAM_BUNDLER;
  const key = process.env.STREAM_PIMLICO_KEY?.trim();
  return (
    fake || (key ? `https://api.pimlico.io/v2/${at}/rpc?apikey=${key}` : null)
  );
};
export const cardReady = () => url(CHAIN_ID) !== null;

async function ask<T>(
  method: string,
  params: unknown[],
  /** 哪条链：默认 Polygon，从别的链搬钱回来时才换 */
  at = CHAIN_ID
): Promise<T> {
  const to = url(at);
  if (!to) {
    throw new Error("network fees are not set up");
  }
  const res = await fetch(to, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });
  const reply = await res.json().catch(() => null);
  if (!reply || reply.error) {
    // 报错里可能带着网址，网址里有钥匙：只留话
    throw new Error(
      `${method}: ${String(reply?.error?.message ?? res.status).slice(0, 200)}`
    );
  }
  return reply.result as T;
}

type Prices = { fast: { maxFeePerGas: Hex; maxPriorityFeePerGas: Hex } };
const random = () =>
  toHex(crypto.getRandomValues(new Uint8Array(20)), { size: 20 });
/** 递单子的账户在每条链上地址一样，各链分别建 */
let me: Address | undefined;
const built = new Set<number>();

type Call = { to: Address; data: Hex };
/** 写好一单，请 Pimlico 看过、答应垫网费。到这里还没送，也没花钱。 */
async function sponsor(
  chain: PublicClient,
  key: Hex,
  call: Call,
  at = CHAIN_ID
) {
  const owner = privateKeyToAccount(key);
  me ??= await chain.readContract({
    address: FACTORY,
    abi: factoryAbi,
    functionName: "getAddress",
    args: [owner.address, 0n],
  });
  if (await chain.getCode({ address: me })) {
    built.add(at);
  }
  const { fast } = await ask<Prices>(
    "pimlico_getUserOperationGasPrice",
    [],
    at
  );
  const op = {
    sender: me,
    // 每单一个随机的号：很多人同时付钱也不用排队
    nonce: toHex(BigInt(random()) << 64n),
    ...(built.has(at)
      ? {}
      : {
          factory: FACTORY,
          factoryData: encodeFunctionData({
            abi: factoryAbi,
            functionName: "createAccount",
            args: [owner.address, 0n],
          }),
        }),
    callData: encodeFunctionData({
      abi: accountAbi,
      functionName: "execute",
      args: [call.to, 0n, call.data],
    }),
    ...fast,
    signature: DUMMY,
  };
  const paid = {
    ...op,
    ...(await ask<Record<string, Hex>>(
      "pm_sponsorUserOperation",
      [op, ENTRY],
      at
    )),
  };
  return paid;
}

/** 送一笔出去，返回它的编号。不等链上确认。 */
export async function carry(
  chain: PublicClient,
  key: Hex,
  call: Call,
  at = CHAIN_ID
): Promise<Hex> {
  const paid = await sponsor(chain, key, call, at);
  const amounts = Object.fromEntries(
    [
      "nonce",
      "callGasLimit",
      "verificationGasLimit",
      "preVerificationGas",
      "maxFeePerGas",
      "maxPriorityFeePerGas",
      "paymasterVerificationGasLimit",
      "paymasterPostOpGasLimit",
    ].flatMap((k) => {
      const v = (paid as Record<string, unknown>)[k];
      return typeof v === "string" ? [[k, BigInt(v)]] : [];
    })
  );
  const hash = getUserOperationHash({
    chainId: at,
    entryPointAddress: ENTRY,
    entryPointVersion: "0.7",
    userOperation: { ...paid, ...amounts } as never,
  });
  const signature = await privateKeyToAccount(key).signMessage({
    message: { raw: hash },
  });
  return await ask<Hex>(
    "eth_sendUserOperation",
    [{ ...paid, signature }, ENTRY],
    at
  );
}

/** 递单子的那个小账户的地址：公司出推广钱也从这里（promo.ts） */
export async function relayAccount(chain: PublicClient, key: Hex) {
  me ??= await chain.readContract({
    address: FACTORY,
    abi: factoryAbi,
    functionName: "getAddress",
    args: [privateKeyToAccount(key).address, 0n],
  });
  return me;
}

let good = { at: 0, ok: false };
/**
 * 真的写一单请它垫，但不送出去：卡有没有绑好、额度够不够，这样才试得出来。
 * 结果记一分钟，免得每个人打开充值页都问一遍。
 */
export async function feesWork(
  chain: PublicClient,
  key: Hex,
  harmless: Call
): Promise<boolean> {
  if (Date.now() - good.at < 60_000 && good.ok) {
    return true;
  }
  try {
    await sponsor(chain, key, harmless);
    good = { at: Date.now(), ok: true };
  } catch (error) {
    console.error("[stream/fees]", (error as Error).message);
    good = { at: Date.now(), ok: false };
    // 有人要充值时就先发现了：早一步告诉老板
    await import("./alert").then((m) => m.tellOwner(error)).catch(() => null);
  }
  return good.ok;
}

/** 等它真的上链，返回链上留下的记录。没成、或者等太久，都抛错。 */
export async function landed(
  hash: Hex,
  seconds = 40,
  at = CHAIN_ID
): Promise<Log[]> {
  const until = Date.now() + seconds * 1000;
  while (Date.now() < until) {
    // 问一次没问到不算什么，接着问
    const receipt = await ask<{ success: boolean; logs?: Log[] } | null>(
      "eth_getUserOperationReceipt",
      [hash],
      at
    ).catch(() => null);
    if (receipt) {
      if (!receipt.success) {
        throw new Error("transaction failed");
      }
      return receipt.logs ?? [];
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("transaction is taking too long");
}
