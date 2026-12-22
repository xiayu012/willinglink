import "server-only";

// 别的链上来的钱，搬回 Polygon（老板 2026-12-22：除了 Solana，什么链都收）。规矩见 README.md。
// 他从 Cash App 之类发钱时选了 Base、Arbitrum、Ethereum 也没关系：同一个地址在这几条链上都通用，
// 钱到了，他浏览器里的小钥匙签一单，在那条链上烧掉；Circle 签个证明，我们拿着证明在 Polygon 上把同样多的钱发进他的钱包。
// 两头的网费都由 Pimlico 垫。我们只递单子：烧多少、发给谁，都写在他签过字的那一单里，改不了。
import {
  type Address,
  createPublicClient,
  encodeFunctionData,
  type Hex,
  http,
  parseAbi,
} from "viem";
import { entryPoint06Abi } from "viem/account-abstraction";
import { db } from "../person";
import { carry, landed } from "./fees";
import { faceOf, pocketOf, type Signed, setup } from "./index";
import {
  bridgeData,
  createCode,
  ENTRY,
  OTHERS,
  type Other,
  operation,
  TRANSMITTER,
  units,
  usdcAbi,
} from "./shared";

/** 再少就不值得搬：两头网费比钱还多 */
const LEAST = units(50);
/** 以太坊上的网费贵得多（建钱包、烧币都在主网上，要好几美元）：少于这个不替他搬 */
const LEAST_ETHEREUM = units(2000);
const least = (chainId: number) => (chainId === 1 ? LEAST_ETHEREUM : LEAST);
const IRIS = "https://iris-api.circle.com";
const transmitterAbi = parseAbi([
  "function receiveMessage(bytes message, bytes attestation) returns (bool)",
]);

const clients = new Map<number, ReturnType<typeof createPublicClient>>();
const chainOf = (other: Other) => {
  let c = clients.get(other.id);
  if (!c) {
    c = createPublicClient({
      transport: http(
        process.env[`STREAM_RPC_${other.id}`]?.trim() || other.rpc,
        { timeout: 10_000 }
      ),
    });
    clients.set(other.id, c);
  }
  return c;
};

export type Away = {
  chain: number;
  name: string;
  /** USDC 最小单位，十进制字符串 */
  units: string;
  /** 钱包在那条链上还没建：签的那一单要顺手建 */
  build: boolean;
  /** 搬回 Polygon 后进哪个钱包 */
  home: Address;
};

/** 他这台设备的小钥匙钱包，在别的链上有没有钱 */
export async function elsewhere(
  visitor: string,
  pocketAddress: string
): Promise<Away[]> {
  const sql = db();
  const pocket = await pocketOf(sql, visitor, pocketAddress).finally(() =>
    sql.end()
  );
  if (!pocket) {
    return [];
  }
  const home = await homeOf(visitor, pocket.address);
  const found = await Promise.all(
    OTHERS.map(async (other) => {
      const chain = chainOf(other);
      const have = await chain
        .readContract({
          address: other.usdc,
          abi: usdcAbi,
          functionName: "balanceOf",
          args: [pocket.address],
        })
        .catch(() => 0n);
      if (have < least(other.id)) {
        return null;
      }
      const code = await chain.getCode({ address: pocket.address });
      return {
        chain: other.id,
        name: other.name,
        units: have.toString(),
        build: !code,
        home,
      };
    })
  );
  return found.filter((x): x is Away => x !== null);
}

/** 钱搬回 Polygon 以后进哪个钱包：开了刷脸钱包的进刷脸钱包，没开的留在小钥匙钱包 */
async function homeOf(visitor: string, pocket: Address) {
  const sql = db();
  try {
    return (await faceOf(sql, visitor))?.address ?? pocket;
  } finally {
    await sql.end();
  }
}

/** 他签好了：在那条链上烧掉，再去 Polygon 上收 */
export async function moveHome(
  visitor: string,
  pocketAddress: string,
  chainId: number,
  amount: bigint,
  proof: Signed
) {
  const on = setup();
  const other = OTHERS.find((o) => o.id === chainId);
  const sql = db();
  const pocket = await pocketOf(sql, visitor, pocketAddress).finally(() =>
    sql.end()
  );
  if (!(on && other && pocket)) {
    return { ok: false };
  }
  const chain = chainOf(other);
  const [have, code, home] = await Promise.all([
    chain.readContract({
      address: other.usdc,
      abi: usdcAbi,
      functionName: "balanceOf",
      args: [pocket.address],
    }),
    chain.getCode({ address: pocket.address }),
    homeOf(visitor, pocket.address),
  ]);
  if (amount < least(other.id) || amount > have) {
    return { ok: false };
  }
  // 一个人十分钟只搬一次：每次都是我们垫网费
  const sql0 = db();
  try {
    const [recent] = await sql0`select 1 from stream.bridge
      where visitor = ${visitor} and created_at > now() - interval '10 minutes'`;
    if (recent) {
      return { ok: false };
    }
  } finally {
    await sql0.end();
  }
  const op = {
    ...operation(
      pocket.address,
      bridgeData(other, home, amount),
      proof.nonce,
      code ? "0x" : createCode([pocket.public_key])
    ),
    signature: proof.signature,
  };
  const request = {
    address: ENTRY,
    abi: entryPoint06Abi,
    functionName: "handleOps",
    args: [[op], on.relay],
  } as const;
  // 先空跑：签字不对、钱不够，就不送
  await chain.simulateContract({ ...request, account: on.relay });
  const hash = await carry(
    chain as never,
    on.key,
    { to: ENTRY, data: encodeFunctionData(request) },
    other.id
  );
  // 先记下来再等：等超时、回话丢了，烧掉的钱也还找得回来（finish 会再问一次）
  const sql2 = db();
  try {
    await sql2`insert into stream.bridge (tx, visitor, address, chain_id, units, state)
      values (${hash}, ${visitor}, ${home}, ${other.id}, ${amount.toString()}, 'sending')
      on conflict do nothing`;
    const logs = await landed(hash, 50, other.id);
    const tx = logs[0]?.transactionHash;
    if (!tx) {
      throw new Error("no transaction");
    }
    await sql2`update stream.bridge set tx = ${tx}, state = 'burned' where tx = ${hash}`;
  } finally {
    await sql2.end();
  }
  await finish(visitor).catch((error) =>
    console.error("[stream/bridge]", (error as Error).message)
  );
  return { ok: true };
}

/** 烧掉了、还没在 Polygon 上收的，拿 Circle 的证明去收。证明还没好就下次再来。 */
export async function finish(visitor: string) {
  const on = setup();
  if (!on) {
    return;
  }
  const sql = db();
  try {
    const rows = await sql<{ tx: Hex; chain_id: number; state: string }[]>`
      select tx, chain_id, state from stream.bridge
      where visitor = ${visitor} and state in ('burned', 'sending')`;
    for (const row of rows) {
      const other = OTHERS.find((o) => o.id === row.chain_id);
      if (!other) {
        continue;
      }
      if (row.state === "sending") {
        // 记下的是单子的号码：问它上链了没有，上了就换成交易号
        const logs = await landed(row.tx, 3, other.id).catch(() => null);
        const tx = logs?.[0]?.transactionHash;
        if (tx) {
          await sql`update stream.bridge set tx = ${tx}, state = 'burned' where tx = ${row.tx}`;
          row.tx = tx;
        } else {
          continue;
        }
      }
      const res = await fetch(
        `${IRIS}/v2/messages/${other.domain}?transactionHash=${row.tx}`,
        { cache: "no-store", signal: AbortSignal.timeout(8000) }
      ).catch(() => null);
      const found = (await res?.json().catch(() => null)) as {
        messages?: { status?: string; message?: Hex; attestation?: Hex }[];
      } | null;
      // 一笔交易里可能有好几个人的烧币（Pimlico 会打包）：全都收，谁的都到谁那里，不会挑错
      const messages = found?.messages ?? [];
      if (
        messages.length === 0 ||
        messages.some(
          (m) => !(m.status === "complete" && m.message && m.attestation)
        )
      ) {
        continue;
      }
      for (const done of messages) {
        try {
          await landed(
            await carry(on.chain, on.key, {
              to: TRANSMITTER,
              data: encodeFunctionData({
                abi: transmitterAbi,
                functionName: "receiveMessage",
                args: [done.message as Hex, done.attestation as Hex],
              }),
            }),
            40
          );
        } catch (error) {
          // 别人（或者 Circle 自己）先收了也算收到：证明只能用一次
          if (
            !/already received|Nonce already used/i.test(
              (error as Error).message
            )
          ) {
            throw error;
          }
        }
      }
      await sql`update stream.bridge set state = 'done' where tx = ${row.tx}`;
    }
  } finally {
    await sql.end();
  }
}
