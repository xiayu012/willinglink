// 钱包的检查（lib/stream/wallet）。只许连本机的临时库和本机的假链，会写假数据。
// 假链：一条空的本机链，把 Polygon 上那几份公开合约的代码抄进去（见 lib/stream/wallet/README.md）。
//   npx tsx --conditions=react-server scripts/stream-wallet-check.ts
import assert from "node:assert/strict";
import {
  createHash,
  generateKeyPairSync,
  type KeyObject,
  randomBytes,
  randomUUID,
  sign as signWith,
} from "node:crypto";
import {
  type Address,
  createClient,
  createPublicClient,
  custom,
  encodeAbiParameters,
  type Hex,
  hexToBytes,
  http,
  keccak256,
  pad,
  toHex,
} from "viem";
import {
  toCoinbaseSmartAccount,
  toWebAuthnAccount,
} from "viem/account-abstraction";
import { polygon } from "viem/chains";
import {
  chargeScene,
  download,
  look,
  sceneCost,
  settleScene,
} from "../lib/stream/credit";
import { db } from "../lib/stream/person";
import { promoAddress } from "../lib/stream/wallet/promo";
import { CASH_OUT_FEE } from "../lib/stream/credit/prices";
import {
  canCarry,
  collect,
  makeReady,
  openFace,
  saveAllow,
  savePocket,
  sendOut,
  setup,
} from "../lib/stream/wallet";
import {
  ALLOWANCES,
  type Allow,
  allowTypedData,
  cashOutData,
  moveData,
  operation,
  type Payee,
  payData,
  spendData,
  USDC,
  usdcAbi,
} from "../lib/stream/wallet/shared";

for (const url of [process.env.POSTGRES_URL, process.env.STREAM_POLYGON_RPC]) {
  if (
    !["127.0.0.1", "localhost"].includes(new URL(url ?? "x://none").hostname)
  ) {
    throw new Error("只能连本机的临时库和假链");
  }
}
process.env.STREAM_PAY = "everyone";
const sql = db();
const on = setup();
assert(on);
const chain = createPublicClient({
  chain: polygon,
  transport: http(process.env.STREAM_POLYGON_RPC),
});
const who = () => `claude-${randomUUID().slice(0, 12)}`;
const has = async (a: Address) =>
  Number(
    await chain.readContract({
      address: USDC,
      abi: usdcAbi,
      functionName: "balanceOf",
      args: [a],
    })
  ) / 10_000;
const fund = (a: Address, cents: number) =>
  chain.request({
    method: "hardhat_setStorageAt" as never,
    params: [
      USDC,
      keccak256(
        encodeAbiParameters([{ type: "address" }, { type: "uint256" }], [a, 9n])
      ),
      pad(toHex(BigInt(cents) * 10_000n), { size: 32 }),
    ] as never,
  });

const sha = (b: Uint8Array) => createHash("sha256").update(b).digest();
const N = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n;
/** 一把 P-256 钥匙，按手机签字的格式签 */
function key() {
  const { privateKey, publicKey } = generateKeyPairSync("ec", {
    namedCurve: "P-256",
  });
  const jwk = publicKey.export({ format: "jwk" });
  const xy = Buffer.concat([
    Buffer.from(jwk.x as string, "base64url"),
    Buffer.from(jwk.y as string, "base64url"),
  ]);
  const account = toWebAuthnAccount({
    credential: { id: "0", publicKey: toHex(xy) },
  });
  return {
    publicKey: toHex(xy),
    cose: Buffer.concat([
      Buffer.from("a5010203262001215820", "hex"),
      xy.subarray(0, 32),
      Buffer.from("225820", "hex"),
      xy.subarray(32),
    ]),
    signer: {
      ...account,
      sign: async ({ hash }: { hash: Hex }) => answer(privateKey, hash),
    } as typeof account,
  };
}
function answer(privateKey: KeyObject, hash: Hex) {
  const clientDataJSON = JSON.stringify({
    type: "webauthn.get",
    challenge: Buffer.from(hexToBytes(hash)).toString("base64url"),
    origin: "https://willinglink.com",
  });
  const auth = Buffer.concat([
    sha(Buffer.from("willinglink.com")),
    Buffer.from([5, 0, 0, 0, 0]),
  ]);
  const rs = signWith(
    "sha256",
    Buffer.concat([auth, sha(Buffer.from(clientDataJSON))]),
    { key: privateKey, dsaEncoding: "ieee-p1363" }
  );
  const s = BigInt(toHex(rs.subarray(32)));
  const low = s > N / 2n ? N - s : s;
  return {
    signature:
      `${toHex(rs.subarray(0, 32))}${low.toString(16).padStart(64, "0")}` as Hex,
    webauthn: {
      authenticatorData: toHex(auth),
      clientDataJSON,
      challengeIndex: clientDataJSON.indexOf('"challenge"'),
      typeIndex: clientDataJSON.indexOf('"type"'),
      userVerificationRequired: false,
    },
    raw: {} as never,
  };
}
type Key = ReturnType<typeof key>;
const client = createClient({
  chain: polygon,
  transport: custom({ request: async () => "0x" }),
});
async function signed(address: Address, k: Key, data: Hex) {
  const nonce = toHex(randomBytes(16));
  const wallet = await toCoinbaseSmartAccount({
    client,
    address,
    owners: [k.signer],
    version: "1.1",
  });
  const signature = await wallet.signUserOperation(
    operation(address, data, nonce) as never
  );
  return { nonce, signature };
}

/** 一个人：刷过脸、开好钱包、充了 cents、答应花 limit。gift 是送的还剩多少。 */
async function person(cents: number, limit: number, gift = 0) {
  const visitor = who();
  const [face, pocket] = [key(), key()];
  await sql`insert into stream.passkey (id, visitor, public_key) values (${visitor}, ${visitor}, ${face.cose})`;
  const { address } = (await savePocket(visitor, pocket.publicKey)) as {
    address: Address;
  };
  const wallet = await openFace(visitor);
  assert(wallet);
  if (gift < 100) {
    await sql`insert into stream.download (visitor, artifact_id, cents, gift_cents)
      values (${visitor}, ${randomUUID()}, ${100 - gift}, ${100 - gift})`;
  }
  const told = {
    cents: limit,
    start: Math.floor(Date.now() / 1000) - 86_400,
    salt: toHex(randomBytes(32)),
  };
  const allow: Allow = { account: wallet.address, spender: address, ...told };
  const smart = await toCoinbaseSmartAccount({
    client,
    address: wallet.address,
    owners: [face.signer, ALLOWANCES],
    version: "1.1",
  });
  const agreed = await smart.signTypedData(allowTypedData(allow));
  assert.deepEqual(await saveAllow(visitor, address, told, agreed), {
    ok: true,
  });
  if (cents > 0) {
    await fund(wallet.address, cents);
    await makeReady(visitor, address);
  }
  return {
    visitor,
    face,
    wallet: wallet.address,
    pocket: address,
    allow,
    told,
    agreed,
    sign: (payees: Payee[]) => signed(address, pocket, payData(allow, payees)),
    signMove: (p: Payee) => signed(address, pocket, moveData(p)),
  };
}
async function picture(maker?: string) {
  const id = randomUUID();
  await sql`insert into stream.artifact (id, factory, genome, owner, arm)
    values (${id}, 'latent-v1', '{}'::jsonb, ${maker ?? "claude-stock"}, 'control')`;
  await sql`insert into stream.image (artifact_id, bytes, mime) values (${id}, ''::bytea, 'image/webp')`;
  if (maker) {
    await sql`insert into stream.scene (id, visitor, words, about, published_at)
      values (${id}, ${maker}, 'x', 'new', now())`;
  }
  return id;
}
const company = on.company;

/** 下载，并等付款真的上链 */
async function buy(
  ...ask: Parameters<typeof download> extends [...infer A, unknown?] ? A : never
) {
  const [visitor, id, shown, pocket, proof] = ask as Parameters<
    typeof download
  >;
  const work: (() => Promise<void>)[] = [];
  const reply = await download(visitor, id, shown, pocket, proof, (w) =>
    work.push(w)
  );
  const during = work.length > 0 ? await look(visitor, [], pocket) : null;
  await Promise.all(work.map((w) => w()));
  // 送的途中和上链以后，数字都一样，不会变小又跳回去
  if (during) {
    assert.equal(during.left, reply.left);
    assert.equal((await look(visitor, [], pocket)).left, reply.left);
  }
  return reply;
}

const checks: [string, () => Promise<void>][] = [
  [
    "创作者没刷过脸也先收到；两笔同时到，送的零头先用掉",
    async () => {
      const maker = who();
      const quiet = key();
      const { address } = (await savePocket(maker, quiet.publicKey)) as {
        address: Address;
      };
      const me = await person(500, 500, 10);
      const [id, before] = [await picture(maker), await has(company)];
      const ask = await buy(me.visitor, id, 20, me.pocket);
      assert.deepEqual(
        [ask.state, ask.maker, ask.left],
        ["sign", address, 510]
      );
      // 送的 0.10 抵连接费，创作者那 0.10 从他钱包出
      const got = await buy(
        me.visitor,
        id,
        20,
        me.pocket,
        await me.sign([{ to: address, cents: 10 }])
      );
      assert.deepEqual([got.state, got.left], ["ok", 490]);
      assert.deepEqual(
        [
          await has(address),
          (await has(company)) - before,
          await has(me.wallet),
        ],
        [10, 0, 490]
      );
      const next = await buy(
        me.visitor,
        await picture(maker),
        20,
        me.pocket,
        await me.sign([
          { to: address, cents: 10 },
          { to: company, cents: 10 },
        ])
      );
      assert.equal(next.state, "ok");
      assert.deepEqual(
        [
          await has(address),
          (await has(company)) - before,
          await has(me.pocket),
        ],
        [20, 10, 0]
      );
      assert.equal((await look(maker, [])).earned, 20);
    },
  ],
  [
    "改了金额、改了收款人、拿别人的签字、重放，都不送也不记",
    async () => {
      const [me, other] = [await person(500, 500), await person(500, 500)];
      const id = await picture();
      const [mine, theirs] = [await has(me.wallet), await has(other.wallet)];
      const bad = [
        await me.sign([{ to: company, cents: 1 }]),
        await me.sign([{ to: other.wallet, cents: 10 }]),
        await other.sign([{ to: company, cents: 10 }]),
      ];
      for (const proof of bad) {
        await assert.rejects(buy(me.visitor, id, 10, me.pocket, proof));
      }
      assert.equal(
        (await buy(me.visitor, id, 10, other.pocket, bad[2])).state,
        "short"
      );
      const good = await me.sign([{ to: company, cents: 10 }]);
      assert.equal(
        (await buy(me.visitor, id, 10, me.pocket, good)).state,
        "ok"
      );
      await assert.rejects(
        buy(me.visitor, await picture(), 10, me.pocket, good)
      );
      assert.deepEqual(
        [await has(me.wallet), await has(other.wallet)],
        [mine - 10, theirs]
      );
      const [{ n }] =
        await sql`select count(*)::int as n from stream.download where visitor = ${me.visitor} and tx is not null`;
      assert.equal(n, 1);
    },
  ],
  [
    "额度花完了就要再刷脸，钱包里还有钱也动不了",
    async () => {
      const me = await person(500, 15);
      const pay = async () =>
        buy(
          me.visitor,
          await picture(),
          10,
          me.pocket,
          await me.sign([{ to: company, cents: 10 }])
        );
      assert.equal((await pay()).state, "ok");
      const no = await pay();
      assert.deepEqual(
        [no.state, no.purse.ready, no.purse.total],
        ["short", 5, 490]
      );
    },
  ],
  [
    "钱没到不登记；签字不对的额度不收",
    async () => {
      const me = await person(0, 500);
      assert.equal((await makeReady(me.visitor, me.pocket)).ready, 0);
      const [row] =
        await sql`select ready_at from stream.wallet where address = ${me.pocket}`;
      assert.equal(row.ready_at, null);
      await assert.rejects(
        saveAllow(me.visitor, me.pocket, { ...me.told, cents: 5000 }, me.agreed)
      );
    },
  ],
  [
    "场记板：画成才收，没画成不收，正在画的先占着",
    async () => {
      const me = await person(20, 500);
      const start = await has(company);
      const draw = async () => {
        const id = randomUUID();
        const proof = {
          pocket: me.pocket,
          signed: await me.sign([{ to: company, cents: 8 }]),
        };
        const ok = await chargeScene(
          { id, visitor: me.visitor, source: null, words: "x", about: "new" },
          proof
        );
        if (ok) {
          await sql`insert into stream.artifact (id, factory, genome, owner, arm) values (${id}, 'latent-v1', '{}'::jsonb, ${me.visitor}, 'mine')`;
          await sql`insert into stream.job (artifact_id, visitor, status) values (${id}, ${me.visitor}, 'running')`;
        }
        return { id, ok };
      };
      const end = (id: string, status: string) =>
        sql`update stream.job set status = ${status} where artifact_id = ${id}`;
      assert.equal(await sceneCost(me.visitor, me.pocket, null), "sign");
      const [a, b, c] = [await draw(), await draw(), await draw()];
      assert.deepEqual([a.ok, b.ok, c.ok], [true, true, false]);
      assert.equal((await look(me.visitor, [], me.pocket)).left, 4);
      await end(a.id, "failed");
      assert.equal((await look(me.visitor, [], me.pocket)).left, 12);
      await end(b.id, "done");
      await settleScene(b.id);
      await settleScene(b.id);
      assert.deepEqual(
        [(await has(company)) - start, await has(me.wallet)],
        [8, 12]
      );
    },
  ],
  [
    "刷脸以后把先收着的钱收进来；转出去要刷脸，别人转不走",
    async () => {
      const [me, thief] = [await person(300, 500), await person(0, 500)];
      await fund(me.pocket, 40);
      assert.deepEqual(
        await collect(
          me.visitor,
          me.pocket,
          40,
          await me.signMove({ to: me.wallet, cents: 40 })
        ),
        { ok: true }
      );
      assert.deepEqual([await has(me.wallet), await has(me.pocket)], [340, 0]);
      const out: Address = "0x000000000000000000000000000000000000dEaD";
      const start = await has(out);
      const move = cashOutData(out, 340, company, CASH_OUT_FEE);
      await assert.rejects(
        sendOut(me.visitor, out, 340, await signed(me.wallet, thief.face, move))
      );
      assert.equal(
        (
          await sendOut(
            me.visitor,
            out,
            340,
            await signed(me.wallet, me.face, move)
          )
        ).ok,
        true
      );
      // 网费 2 分给公司，其余到他填的地址
      assert.deepEqual(
        [(await has(out)) - start, await has(me.wallet)],
        [340 - CASH_OUT_FEE, 0]
      );
    },
  ],
  [
    "换了手机：刷脸认回来，再答应一次额度，花的还是原来钱包里的钱",
    async () => {
      const me = await person(300, 500);
      const next = key();
      const { address } = (await savePocket(me.visitor, next.publicKey)) as {
        address: Address;
      };
      assert.equal((await openFace(me.visitor))?.address, me.wallet);
      assert.deepEqual(
        [
          (await look(me.visitor, [], address)).left,
          (await look(me.visitor, [], address)).purse.ready,
        ],
        [300, 0]
      );
      const told = {
        cents: 300,
        start: Math.floor(Date.now() / 1000) - 86_400,
        salt: toHex(randomBytes(32)),
      };
      const allow: Allow = { account: me.wallet, spender: address, ...told };
      const smart = await toCoinbaseSmartAccount({
        client,
        address: me.wallet,
        owners: [me.face.signer, ALLOWANCES],
        version: "1.1",
      });
      assert.deepEqual(
        await saveAllow(
          me.visitor,
          address,
          told,
          await smart.signTypedData(allowTypedData(allow))
        ),
        { ok: true }
      );
      await makeReady(me.visitor, address);
      const proof = await signed(
        address,
        next,
        payData(allow, [{ to: company, cents: 10 }])
      );
      assert.equal(
        (await buy(me.visitor, await picture(), 10, address, proof)).state,
        "ok"
      );
      assert.equal(await has(me.wallet), 290);
    },
  ],
  [
    "以前发布过图的创作者，知道要补地址；垫网费的那边不通就不让充",
    async () => {
      const maker = who();
      assert.equal((await look(maker, [])).needsAddress, false);
      await picture(maker);
      assert.equal((await look(maker, [])).needsAddress, true);
      await savePocket(maker, key().publicKey);
      assert.equal((await look(maker, [])).needsAddress, false);
      const real = process.env.STREAM_BUNDLER;
      process.env.STREAM_BUNDLER = "http://127.0.0.1:1";
      assert.equal(await canCarry(), false);
      process.env.STREAM_BUNDLER = real;
      assert.equal(await canCarry(), true);
    },
  ],
  [
    "钱到的时候他不在页面上：回来能看出来，点下载时会先登记好",
    async () => {
      const me = await person(0, 500);
      await fund(me.wallet, 100);
      assert.equal(
        (await look(me.visitor, [], me.pocket)).purse.unregistered,
        true
      );
      const proof = await me.sign([{ to: company, cents: 10 }]);
      assert.equal(
        (await buy(me.visitor, await picture(), 10, me.pocket, proof)).state,
        "ok"
      );
      assert.equal(
        (await look(me.visitor, [], me.pocket)).purse.unregistered,
        false
      );
      // 两个页面同时问，也只登记一次
      const two = await person(0, 500);
      await fund(two.wallet, 100);
      await Promise.all([
        makeReady(two.visitor, two.pocket),
        makeReady(two.visitor, two.pocket),
      ]);
      assert.equal((await look(two.visitor, [], two.pocket)).purse.ready, 100);
    },
  ],
  [
    "送到了但回话丢了：算付过，不付两遍；上了链但没付成：算没付",
    async () => {
      const maker = who();
      await savePocket(maker, key().publicKey);
      const me = await person(100, 500);
      const [{ address: theirs }] = await sql<{ address: Address }[]>`
      select address from stream.wallet where visitor = ${maker}`;
      const to = [
        { to: theirs, cents: 10 },
        { to: company, cents: 10 },
      ];
      const id = await picture(maker);
      const proof = await me.sign(to);
      await fetch(process.env.STREAM_BUNDLER as string, {
        method: "POST",
        body: JSON.stringify({ id: 1, method: "test_mute", params: [] }),
      });
      assert.equal(
        (await buy(me.visitor, id, 20, me.pocket, proof)).state,
        "ok"
      );
      const row = async (of: string) =>
        (
          await sql`select tx, creator_cents from stream.download
        where visitor = ${me.visitor} and artifact_id = ${of}`
        )[0];
      assert.deepEqual(
        [(await row(id)).tx, (await row(id)).creator_cents],
        ["0x", 10]
      );
      assert.deepEqual([await has(theirs), await has(me.wallet)], [10, 80]);
      // 答应他以后、送出去以前，钱包空了
      const next = await picture(maker);
      const work: (() => Promise<void>)[] = [];
      const told = await download(
        me.visitor,
        next,
        20,
        me.pocket,
        await me.sign(to),
        (w) => work.push(w)
      );
      assert.equal(told.state, "ok");
      await fund(me.wallet, 0);
      await work[0]();
      assert.deepEqual(
        [(await row(next)).tx, (await row(next)).creator_cents],
        ["failed", 0]
      );
      assert.equal(await has(theirs), 10);
    },
  ],
  [
    "没有手机解锁：钱放在浏览器的小钥匙钱包里，直接花；开了刷脸钱包以后就不能再这么花",
    async () => {
      const me = who();
      const pocket = key();
      const { address } = (await savePocket(me, pocket.publicKey)) as {
        address: Address;
      };
      await sql`insert into stream.download (visitor, artifact_id, cents, gift_cents)
      values (${me}, ${randomUUID()}, 100, 100)`;
      await fund(address, 100);
      const before = await look(me, [], address);
      assert.deepEqual([before.left, before.purse.ready], [100, 100]);
      const maker = who();
      await savePocket(maker, key().publicKey);
      const [{ address: theirs }] = await sql<{ address: Address }[]>`
      select address from stream.wallet where visitor = ${maker}`;
      const to = [
        { to: theirs, cents: 10 },
        { to: company, cents: 10 },
      ];
      const id = await picture(maker);
      const proof = await signed(address, pocket, spendData(null, to));
      assert.equal((await buy(me, id, 20, address, proof)).state, "ok");
      assert.deepEqual([await has(address), await has(theirs)], [80, 10]);
      assert.equal((await look(me, [], address)).left, 80);
      // 改了收款人：不送
      const bad = await signed(
        address,
        pocket,
        spendData(null, [{ to: company, cents: 20 }])
      );
      await assert.rejects(buy(me, await picture(maker), 20, address, bad));
      assert.equal(await has(address), 80);
    },
  ],
  [
    "没有手机解锁也能提现：小钥匙签字转到他填的地址；别人的钥匙、别人的地址都转不走",
    async () => {
      const me = who();
      const pocket = key();
      const { address } = (await savePocket(me, pocket.publicKey)) as {
        address: Address;
      };
      await fund(address, 60);
      const out: Address = "0x000000000000000000000000000000000000bEEF";
      const start = await has(out);
      const move = cashOutData(out, 60, company, CASH_OUT_FEE);
      // 别人的钥匙签的：转不走
      await assert.rejects(
        sendOut(me, out, 60, await signed(address, key(), move), address)
      );
      // 冒充别人的地址：不认
      assert.equal(
        (
          await sendOut(
            who(),
            out,
            60,
            await signed(address, pocket, move),
            address
          )
        ).ok,
        false
      );
      // 签的是别的地址：转不走
      await assert.rejects(
        sendOut(
          me,
          "0x000000000000000000000000000000000000dEaD",
          60,
          await signed(address, pocket, move),
          address
        )
      );
      assert.equal(
        (
          await sendOut(
            me,
            out,
            60,
            await signed(address, pocket, move),
            address
          )
        ).ok,
        true
      );
      assert.deepEqual(
        [(await has(out)) - start, await has(address)],
        [60 - CASH_OUT_FEE, 0]
      );
    },
  ],
  [
    "用送的钱下载：公司替他付作者那 $0.10；没推给过他的、跟作者同一个网络的、超了上限的都不付",
    async () => {
      const promo = await promoAddress();
      assert(promo);
      await fund(promo, 1000);
      const maker = who();
      await savePocket(maker, key().publicKey);
      const [{ address: theirs }] = await sql<{ address: Address }[]>`
        select address from stream.wallet where visitor = ${maker}`;
      const net = (n: string, v: string) =>
        sql`insert into stream.trace (visitor, net) values (${v}, ${n})
          on conflict (visitor) do update set net = excluded.net`;
      await net("home-of-maker", maker);
      // 看不出网络的：不付
      const fan = async (where: string, served = true) => {
        const v = who();
        await net(where, v);
        const id = await picture(maker);
        // 只有信息流真推过的（fed）才算；点赞补记的那种不算
        await sql`insert into stream.served (visitor, artifact_id, arm, fed)
          values (${v}, ${id}, 'control', ${served})`;
        const work: (() => Promise<void>)[] = [];
        const reply = await download(
          v,
          id,
          20,
          null,
          null,
          (w) => work.push(w),
          where
        );
        await Promise.all(work.map((w) => w()));
        assert.equal(reply.state, "ok");
        return v;
      };
      const start = await has(theirs);
      await fan("");
      assert.equal((await has(theirs)) - start, 0);
      await fan("cafe-1");
      assert.equal((await has(theirs)) - start, 10);
      assert.equal((await look(maker, [])).earned, 10);
      // 没在信息流里推给过他：直接拿编号调接口的
      await fan("cafe-2", false);
      // 跟作者同一个网络：自己换身份下自己的
      await fan("home-of-maker");
      assert.equal((await has(theirs)) - start, 10);
      // 同一个网络上第三个身份：不付
      await fan("school");
      await fan("school");
      await fan("school");
      assert.equal((await has(theirs)) - start, 30);
      // 一天的上限：已经拿满 $1 就不再付
      await sql`insert into stream.promo (visitor, artifact_id, maker, address, cents, tx)
        values (${who()}, ${randomUUID()}, ${maker}, ${theirs}, 70, 'earlier')`;
      await fan("cafe-3");
      assert.equal((await has(theirs)) - start, 30);
    },
  ],
  [
    "一张签字只能买一张：拿同一张签字连着下好几张，第二张起都不给",
    async () => {
      const me = await person(300, 500);
      const [a, b] = [await picture(), await picture()];
      const proof = await me.sign([{ to: company, cents: 10 }]);
      const work: (() => Promise<void>)[] = [];
      const first = await download(me.visitor, a, 10, me.pocket, proof, (w) =>
        work.push(w)
      );
      assert.equal(first.state, "ok");
      await assert.rejects(
        download(me.visitor, b, 10, me.pocket, proof, (w) => work.push(w))
      );
      await Promise.all(work.map((w) => w()));
      assert.equal(await has(me.wallet), 290);
    },
  ],
  [
    "抢不走别人的收款地址",
    async () => {
      const [maker, thief] = [who(), who()];
      const k = key();
      await savePocket(maker, k.publicKey);
      assert.deepEqual(await savePocket(thief, k.publicKey), { taken: true });
    },
  ],
];

async function main() {
  let bad = 0;
  for (const [name, run] of checks) {
    try {
      await run();
      console.log("✓", name);
    } catch (error) {
      bad += 1;
      console.log(
        "✗",
        name,
        "\n",
        String((error as Error).stack).slice(0, 900)
      );
    }
  }
  await sql.end();
  process.exit(bad ? 1 : 0);
}
main();
