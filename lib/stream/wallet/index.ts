import "server-only";

// 用户自己的钱包，服务器这边：算地址、查余额、把他签好的单子送到链上、付网费。
// 我们没有他的钥匙，动不了他的钱。规矩见 README.md。
import {
  type Address,
  createPublicClient,
  encodeFunctionData,
  getAddress,
  type Hex,
  http,
  isAddress,
  isAddressEqual,
  isHex,
  parseEventLogs,
  size,
  toHex,
} from "viem";
import { entryPoint06Abi } from "viem/account-abstraction";
import { privateKeyToAccount } from "viem/accounts";
import { polygon } from "viem/chains";
import { db, type Sql } from "../person";
import { pointOf } from "../person/passkey";
import { cardReady, carry, feesWork, landed } from "./fees";
import {
  ALLOWANCES,
  type Allow,
  allowancesAbi,
  cents,
  ENTRY,
  FACTORY,
  faceOwners,
  factoryAbi,
  cashOutData,
  moveData,
  operation,
  spendData,
  permission,
  type Payee,
  USDC,
  usdcAbi,
} from "./shared";
import { CASH_OUT_FEE } from "../credit/prices";

/**
 * STREAM_COMPANY_WALLET：公司收连接费的地址。
 * STREAM_RELAY_KEY：递单子的那个账户的钥匙，里面没有钱。STREAM_PIMLICO_KEY：垫网费的（fees.ts）。
 * 没配齐，钱包就不开，送的 1.00 照样能用。
 */
export function setup() {
  const rpc = process.env.STREAM_POLYGON_RPC?.trim();
  const company = process.env.STREAM_COMPANY_WALLET?.trim();
  const key = process.env.STREAM_RELAY_KEY?.trim();
  if (
    !(rpc && company && isAddress(company) && key && isHex(key) && cardReady())
  ) {
    return null;
  }
  const transport = http(rpc, { batch: true, timeout: 10_000 });
  return {
    company: getAddress(company),
    chain: createPublicClient({ chain: polygon, transport }),
    key,
    /** 只用来空跑一遍，看单子通不通 */
    relay: privateKeyToAccount(key).address,
  };
}
type On = NonNullable<ReturnType<typeof setup>>;

export type Wallet = {
  address: Address;
  public_key: Hex;
  credential: string | null;
  allow: Allow | null;
  allow_signature: Hex | null;
  ready: boolean;
};
const COLUMNS = (sql: Sql) =>
  sql`address, public_key, credential, allow, allow_signature, ready_at is not null as ready`;

/** 他最近开的刷脸钱包 */
export async function faceOf(sql: Sql, visitor: string) {
  const [row] = await sql<Wallet[]>`
    select ${COLUMNS(sql)} from stream.wallet
    where visitor = ${visitor} and kind = 'face' order by created_at desc limit 1`;
  return row ?? null;
}
/** 这台设备的小钥匙 */
export async function pocketOf(sql: Sql, visitor: string, address: string) {
  const [row] = await sql<Wallet[]>`
    select ${COLUMNS(sql)} from stream.wallet
    where visitor = ${visitor} and kind = 'pocket' and address = ${address}`;
  return row ?? null;
}

/** 发布过作品、还没有收款地址的创作者：让他的浏览器悄悄补一个。 */
export async function needsAddress(sql: Sql, visitor: string) {
  if (!setup()) {
    return false;
  }
  const [row] = await sql<{ yes: boolean }[]>`
    select exists (select 1 from stream.scene where visitor = ${visitor} and published_at is not null)
      and not exists (select 1 from stream.wallet where visitor = ${visitor}) as yes`;
  return row.yes;
}

/** 付给创作者时，钱到哪：刷脸钱包优先，没有就先到他手机里那把小钥匙的地址。 */
export async function payeesOf(sql: Sql, makers: string[]) {
  if (makers.length === 0) {
    return new Map<string, Address>();
  }
  const rows = await sql<{ visitor: string; address: Address }[]>`
    select distinct on (visitor) visitor, address from stream.wallet
    where visitor = any(${makers})
    order by visitor, kind, created_at`;
  return new Map(rows.map((r) => [r.visitor, r.address]));
}

/** 网费有人垫，才让人充值：钱进得来、花不出去，比充不了更糟。 */
export async function canCarry() {
  const on = setup();
  return on
    ? await feesWork(on.chain, on.key, {
        to: USDC,
        data: encodeFunctionData({
          abi: usdcAbi,
          functionName: "balanceOf",
          args: [on.company],
        }),
      })
    : false;
}

const balance = async (on: On, address: Address) =>
  cents(
    await on.chain.readContract({
      address: USDC,
      abi: usdcAbi,
      functionName: "balanceOf",
      args: [address],
    })
  );
/** 答应过的额度还剩多少 */
const allowLeft = async (on: On, a: Allow) => {
  const now = await on.chain.readContract({
    address: ALLOWANCES,
    abi: allowancesAbi,
    functionName: "getCurrentPeriod",
    args: [permission(a)],
  });
  return Math.max(0, a.cents - cents(now.spend));
};

export type Purse = {
  /** 他自己的钱，包括还在小钥匙那边没收进来的 */
  total: number;
  /** 刷脸钱包里的 */
  inside: number;
  /** 这台设备不用再刷脸就能花的 */
  ready: number;
  /** 小钥匙那边等着收进来的 */
  waiting: number;
  /** 钱到了，额度还没登记：他切走时页面关了。浏览器看到就悄悄补上 */
  unregistered: boolean;
};
export const EMPTY: Purse = {
  total: 0,
  inside: 0,
  ready: 0,
  waiting: 0,
  unregistered: false,
};

/** 他的钱包里有多少。没有钱包就不去问链上。 */
export async function purseOf(
  sql: Sql,
  visitor: string,
  pocketAddress: string | null
): Promise<Purse> {
  const on = setup();
  const [face, pocket] = [
    await faceOf(sql, visitor),
    pocketAddress ? await pocketOf(sql, visitor, pocketAddress) : null,
  ];
  if (!on || !(face || pocket)) {
    return EMPTY;
  }
  const allow = pocket?.allow;
  const usable = Boolean(face && allow && allow.account === face.address);
  const [inside, waiting, limit] = await Promise.all([
    face ? balance(on, face.address) : 0,
    pocket ? balance(on, pocket.address) : 0,
    usable && allow ? allowLeft(on, allow) : 0,
  ]);
  // 已经答应付、还没上链的：排着队的场记板、正在送的下载。先扣掉，数字才不会变小又跳回去
  const [held] = await sql<{ n: number }[]>`
    select (
      (select coalesce(sum(s.cents - s.gift_cents), 0) from stream.scene s
        join stream.job j on j.artifact_id = s.id
        where s.visitor = ${visitor} and s.pay is not null and s.tx is null
          and j.status in ('queued', 'running'))
      + (select coalesce(sum(cents - gift_cents), 0) from stream.download
        where visitor = ${visitor} and tx = ${SENDING}
          and created_at > now() - interval '2 minutes')
    )::int as n`;
  // 简易钱包（没有手机解锁）：钱就在小钥匙那边，直接花
  if (!face && pocket) {
    const free = Math.max(0, waiting - held.n);
    return {
      total: free,
      inside: 0,
      ready: free,
      waiting,
      unregistered: false,
    };
  }
  const free = Math.max(0, inside - held.n);
  const ready = Math.min(free, Math.max(0, limit - held.n));
  return {
    total: free + waiting,
    inside: free,
    ready,
    waiting,
    unregistered: ready > 0 && pocket?.ready === false,
  };
}

/** 钱包先有地址，后有本体：第一次要动钱时才建，网费我们付。 */
async function build(on: On, address: Address, owners: Hex[]) {
  if (await on.chain.getCode({ address })) {
    return;
  }
  await landed(
    await carry(on.chain, on.key, {
      to: FACTORY,
      data: encodeFunctionData({
        abi: factoryAbi,
        functionName: "createAccount",
        args: [owners, 0n],
      }),
    })
  );
}

/** 他挑的付款方式（充值窗口里先选好那一种） */
export type Method = "apple" | "google" | "card" | "bank";

export type Signed = { nonce: Hex; signature: Hex };
export const signed = (v: unknown): Signed | null => {
  const s = (v ?? {}) as Record<string, unknown>;
  return isHex(s.nonce) && size(s.nonce) <= 16 && isHex(s.signature)
    ? { nonce: s.nonce, signature: s.signature }
    : null;
};

/** 上了链，但这笔钱没付成 */
class Refused extends Error {}

/** 他签好的一单：先在链上空跑一遍，跑不通就抛错。通了返回“送出去”这个动作。 */
async function check(
  on: On,
  sender: Address,
  callData: Hex,
  { nonce, signature }: Signed
): Promise<(seconds?: number) => Promise<Hex>> {
  // 签字对不对由下面那一步查；这里查的是钱够不够、额度够不够
  await on.chain.call({ account: ENTRY, to: sender, data: callData });
  const request = {
    address: ENTRY,
    abi: entryPoint06Abi,
    functionName: "handleOps",
    args: [[{ ...operation(sender, callData, nonce), signature }], on.relay],
  } as const;
  await on.chain.simulateContract({ ...request, account: on.relay });
  return async (seconds) => {
    const hash = await carry(on.chain, on.key, {
      to: ENTRY,
      data: encodeFunctionData(request),
    });
    // 外面那层成了，不等于里面这笔付款成了：看里面自己的记录
    const events = parseEventLogs({
      abi: entryPoint06Abi,
      eventName: "UserOperationEvent",
      logs: await landed(hash, seconds),
    });
    if (
      events.some(
        (e) => isAddressEqual(e.args.sender, sender) && !e.args.success
      )
    ) {
      throw new Refused("payment failed");
    }
    return hash;
  };
}

/** 这一单是不是已经上过链了（每一单的号码只能用一次） */
const used = async (on: On, sender: Address, nonce: Hex) => {
  const n = operation(sender, "0x", nonce).nonce;
  return (
    (await on.chain.readContract({
      address: ENTRY,
      abi: entryPoint06Abi,
      functionName: "getNonce",
      args: [sender, n >> 64n],
    })) > n
  );
};

/** 正在送、还没上链 */
export const SENDING = "sending";

/**
 * 一张签好的单子只能用一次（2026-12-22 审查：同一张签字在上链前能连着买好几张图）。
 * 跟要付的那一笔放在同一个数据库事务里：事务没成，号码也不算用过。
 */
export async function spend(sql: Sql, sender: Address, nonce: Hex) {
  const done = await sql`insert into stream.spent (sender, nonce)
    values (${sender.toLowerCase()}, ${nonce.toLowerCase()})
    on conflict do nothing returning 1`;
  if (done.length === 0) {
    throw new Error("this payment was already used");
  }
}

/**
 * 从他答应的额度里付：创作者一笔，公司一笔。
 * 通得过就返回“送出去”的动作，由外面在回答他之后再做：他不用干等，存图的框也来得及弹。
 */
export async function pay(
  sql: Sql,
  pocket: Wallet,
  creator: Address | null,
  part: { theirs: number; ours: number },
  proof: Signed
): Promise<() => Promise<Hex>> {
  const on = setup();
  if (!on) {
    throw new Error("wallet is not ready");
  }
  if (pocket.allow) {
    await register(sql, on, pocket);
  } else {
    // 简易钱包：只有没开刷脸钱包的人才这么付
    const [face] = await sql`
      select 1 from stream.wallet f join stream.wallet p on p.visitor = f.visitor
      where p.address = ${pocket.address} and f.kind = 'face'`;
    if (face) {
      throw new Error("wallet is not ready");
    }
    await build(on, pocket.address, [pocket.public_key]);
  }
  const go = await check(
    on,
    pocket.address,
    spendData(pocket.allow, payees(on.company, creator, part)),
    proof
  );
  // 没付成的那一单号码也用掉了，再送只会被当成付过：记住，不再送
  let refused: Refused | null = null;
  return async () => {
    if (refused) {
      throw refused;
    }
    try {
      return await go(18);
    } catch (error) {
      // 回话丢了、或者等太久，但其实送到了：问链上，别把付过的记成没付。
      // 真没送到就抛错，外面再送一次；同一单的号码只能用一次，不会付两遍。
      if (error instanceof Refused) {
        refused = error;
      } else if (await used(on, pocket.address, proof.nonce)) {
        return "0x";
      }
      throw error;
    }
  };
}
export const payees = (
  company: Address,
  creator: Address | null,
  part: { theirs: number; ours: number }
): Payee[] => [
  ...(creator && part.theirs > 0 ? [{ to: creator, cents: part.theirs }] : []),
  ...(part.ours > 0 ? [{ to: company, cents: part.ours }] : []),
];

async function open<T>(work: (sql: Sql, on: On) => Promise<T>): Promise<T> {
  const on = setup();
  if (!on) {
    throw new Error("wallets are not set up");
  }
  const sql = db();
  try {
    return await work(sql, on);
  } finally {
    await sql.end();
  }
}
const addressFor = (on: On, owners: Hex[]) =>
  on.chain.readContract({
    address: FACTORY,
    abi: factoryAbi,
    functionName: "getAddress",
    args: [owners, 0n],
  });

/** 记下这台设备的小钥匙（只有公钥），返回它的收款地址。 */
export const savePocket = (visitor: string, publicKey: Hex) =>
  open(async (sql, on) => {
    const address = await addressFor(on, [publicKey]);
    await sql`insert into stream.wallet (address, visitor, kind, public_key)
      values (${address}, ${visitor}, 'pocket', ${publicKey})
      on conflict (address) do nothing`;
    // 已经是别人的就不给：公钥上链以后谁都看得到，不能靠报公钥把别人的收款地址抢过来
    return (await pocketOf(sql, visitor, address))
      ? { address }
      : { taken: true };
  });

export type Face = { address: Address; credential: string; publicKey: Hex };
/** 他存过的脸对应的钱包。没存过脸就是 null。 */
export const openFace = (visitor: string) =>
  open(async (sql, on): Promise<Face | null> => {
    const had = await faceOf(sql, visitor);
    if (had?.credential) {
      return {
        address: had.address,
        credential: had.credential,
        publicKey: had.public_key,
      };
    }
    const keys = await sql<{ id: string; public_key: Uint8Array }[]>`
      select id, public_key from stream.passkey where visitor = ${visitor}
      order by created_at desc`;
    const key = keys.find((k) => pointOf(k.public_key));
    const point = key && pointOf(key.public_key);
    if (!(key && point)) {
      return null;
    }
    const publicKey = toHex(point);
    const address = await addressFor(on, faceOwners(publicKey));
    // 已经是别人的就不给：公钥在链上谁都看得到，不能靠报公钥把别人的钱包抢过来
    await sql`insert into stream.wallet (address, visitor, kind, public_key, credential)
      values (${address}, ${visitor}, 'face', ${publicKey}, ${key.id})
      on conflict (address) do nothing`;
    const [mine] = await sql`select 1 from stream.wallet
      where address = ${address} and visitor = ${visitor}`;
    return mine ? { address, credential: key.id, publicKey } : null;
  });

/** 他刷脸答应了额度：先验签字，再记下来。钱到了才登记到链上（ready），免得白花网费。 */
export const saveAllow = (
  visitor: string,
  pocketAddress: string,
  told: { cents: number; start: number; salt: Hex },
  signature: Hex
) =>
  open(async (sql, on) => {
    const [face, pocket] = [
      await faceOf(sql, visitor),
      await pocketOf(sql, visitor, pocketAddress),
    ];
    if (!(face && pocket)) {
      return { ok: false };
    }
    const allow: Allow = {
      account: face.address,
      spender: pocket.address,
      ...told,
    };
    await on.chain.simulateContract({
      address: ALLOWANCES,
      abi: allowancesAbi,
      functionName: "approveWithSignature",
      args: [permission(allow), signature],
      account: on.relay,
    });
    await sql`update stream.wallet
      set allow = ${sql.json(allow)}, allow_signature = ${signature}, ready_at = null
      where address = ${pocket.address}`;
    return { ok: true };
  });

/** 把额度登记到链上，以后点一下就能花。同一把小钥匙一次只登记一回。 */
async function register(sql: Sql, on: On, pocket: Wallet) {
  const { allow, allow_signature: signature, address } = pocket;
  if (pocket.ready || !(allow && signature)) {
    return;
  }
  const lock = `stream-ready:${address}`;
  await sql`select pg_advisory_lock(hashtextextended(${lock}, 0))`;
  try {
    const [now] = await sql`
      select 1 from stream.wallet where address = ${address} and ready_at is not null`;
    if (now) {
      return;
    }
    await build(on, address, [pocket.public_key]);
    await landed(
      await carry(on.chain, on.key, {
        to: ALLOWANCES,
        data: encodeFunctionData({
          abi: allowancesAbi,
          functionName: "approveWithSignature",
          args: [permission(allow), signature],
        }),
      })
    );
    await sql`update stream.wallet set ready_at = now() where address = ${address}`;
  } finally {
    await sql`select pg_advisory_unlock(hashtextextended(${lock}, 0))`;
  }
}

/** 钱到了没有。到了就登记好额度。 */
export const makeReady = (visitor: string, pocketAddress: string) =>
  open(async (sql, on) => {
    const pocket = await pocketOf(sql, visitor, pocketAddress);
    const purse = await purseOf(sql, visitor, pocketAddress);
    if (pocket && purse.ready > 0) {
      await register(sql, on, pocket);
    }
    return purse;
  });

/** 把小钥匙那边等着的钱，收进他的刷脸钱包。 */
export const collect = (
  visitor: string,
  pocketAddress: string,
  amount: number,
  proof: Signed
) =>
  open(async (sql, on) => {
    const [face, pocket] = [
      await faceOf(sql, visitor),
      await pocketOf(sql, visitor, pocketAddress),
    ];
    // 一次收全部，至少 10 美分：每收一次都是我们垫网费，不能拿一分一分来耗
    if (
      !(face && pocket) ||
      amount < LEAST_COLLECT ||
      (await balance(on, pocket.address)) !== amount
    ) {
      return { ok: false };
    }
    await spend(sql, pocket.address, proof.nonce);
    await build(on, pocket.address, [pocket.public_key]);
    const go = await check(
      on,
      pocket.address,
      moveData({ to: face.address, cents: amount }),
      proof
    );
    await landedOrUsed(on, go, pocket.address, proof.nonce);
    return { ok: true };
  });

/** 收进刷脸钱包，至少这么多美分 */
export const LEAST_COLLECT = 10;

/** 送出去；等太久或回话丢了，问链上这一单用掉没有：用掉了就是送到了，别让他以为没动、再提一次 */
async function landedOrUsed(
  on: On,
  go: (seconds?: number) => Promise<Hex>,
  sender: Address,
  nonce: Hex
): Promise<Hex> {
  try {
    return await go();
  } catch (error) {
    if (!(error instanceof Refused) && (await used(on, sender, nonce))) {
      return "0x";
    }
    throw error;
  }
}

/**
 * 把钱转到他自己的别处（Cash App、Coinbase、Robinhood……），换成美元在那边办。
 * 有刷脸钱包的刷脸；没有的（简易钱包，老板 2026-12-22 要能提）用这台浏览器的小钥匙签。
 */
export const sendOut = (
  visitor: string,
  to: Address,
  amount: number,
  proof: Signed,
  pocketAddress: string | null = null
) =>
  open(async (sql, on) => {
    const face = await faceOf(sql, visitor);
    const pocket =
      !face && pocketAddress
        ? await pocketOf(sql, visitor, pocketAddress)
        : null;
    const from = face
      ? { address: face.address, owners: faceOwners(face.public_key) }
      : pocket
        ? { address: pocket.address, owners: [pocket.public_key] }
        : null;
    // 正在付、还没上链的下载和场记板先扣掉：不能把要付给别人的钱先提走（2026-12-22 审查）
    const purse = await purseOf(sql, visitor, pocketAddress);
    const free = face ? purse.inside : purse.total;
    if (!from || amount <= CASH_OUT_FEE || free < amount) {
      return { ok: false };
    }
    await spend(sql, from.address, proof.nonce);
    await build(on, from.address, from.owners);
    const go = await check(
      on,
      from.address,
      cashOutData(to, amount, on.company, CASH_OUT_FEE),
      proof
    );
    const hash = await landedOrUsed(on, go, from.address, proof.nonce);
    return { ok: true, hash };
  });
