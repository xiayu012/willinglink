import "server-only";

// 把一笔交易送到链上，网费由我们自己的小账户付（老板 2026-12-21：只靠 Coinbase 一家）。
// 小账户的钥匙是 STREAM_RELAY_KEY，里面只放一点 POL，从公司的 Coinbase 买了转进来。
// 它只负责“递单子、付网费”：用户的付款是用户自己签好的，它改不了，也碰不到用户的钱。
import {
  type Address,
  createWalletClient,
  type Hex,
  http,
  keccak256,
  type Log,
  type PublicClient,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { polygon } from "viem/chains";
import { db } from "../person";

/** 至少要剩这么多 POL（2026-12-21 约 $0.30，够五十次下载），再少就不让人充值 */
const FLOOR = 5n * 10n ** 18n;
/** Polygon 要求的最低小费 */
const TIP = 30n * 10n ** 9n;

type Call = { to: Address; data: Hex };

/** 小账户里的网费还够不够。问不到也当不够：钱进得来、花不出去，比充不了更糟。 */
export async function feesWork(chain: PublicClient, key: Hex) {
  try {
    const left = await chain.getBalance({
      address: privateKeyToAccount(key).address,
    });
    if (left < FLOOR) {
      console.error("[stream/fees] fee account is low", String(left));
    }
    return left >= FLOOR;
  } catch (error) {
    console.error("[stream/fees]", (error as Error).message);
    return false;
  }
}

/** 送一笔出去，返回它的编号。不等链上确认。 */
export async function carry(
  chain: PublicClient,
  key: Hex,
  { to, data }: Call
): Promise<Hex> {
  const account = privateKeyToAccount(key);
  const send = createWalletClient({
    account,
    chain: polygon,
    transport: http(chain.transport.url, { timeout: 10_000 }),
  });
  const [gas, block, tip] = await Promise.all([
    chain.estimateGas({ account, to, data }),
    chain.getBlock(),
    chain.estimateMaxPriorityFeePerGas().catch(() => TIP),
  ]);
  const maxPriorityFeePerGas = tip > TIP ? tip : TIP;
  // 一次只送一单：两台服务器同时送，号码会撞
  const sql = db();
  try {
    await sql`select pg_advisory_lock(hashtextextended('stream-relay', 0))`;
    let nonce = await chain.getTransactionCount({
      address: account.address,
      blockTag: "pending",
    });
    for (let turn = 0; ; turn++) {
      const raw = await send.signTransaction({
        to,
        data,
        nonce,
        gas: (gas * 6n) / 5n,
        maxPriorityFeePerGas,
        // 出价留一倍余地：只多收实际用的那么多，出低了会卡住后面所有的单子
        maxFeePerGas: (block.baseFeePerGas ?? 0n) * 2n + maxPriorityFeePerGas,
      });
      const hash = keccak256(raw);
      try {
        await send.sendRawTransaction({ serializedTransaction: raw });
        return hash;
      } catch (error) {
        // 回话丢了、其实送到了：认这一单，不再送
        if (await chain.getTransaction({ hash }).catch(() => null)) {
          return hash;
        }
        // 问到的号码是旧的（各台节点快慢不一）：往后挪一个再送
        const stale = /nonce|underpriced|already known/i.test(
          (error as Error).message
        );
        if (!stale || turn === 3) {
          throw error;
        }
        nonce++;
      }
    }
  } finally {
    await sql.end();
  }
}

/** 等它真的上链，返回链上留下的记录。没成、或者等太久，都抛错。 */
export async function landed(
  chain: PublicClient,
  hash: Hex,
  seconds = 40
): Promise<Log[]> {
  const receipt = await chain.waitForTransactionReceipt({
    hash,
    pollingInterval: 1000,
    timeout: seconds * 1000,
  });
  if (receipt.status !== "success") {
    throw new Error("transaction failed");
  }
  return receipt.logs;
}
