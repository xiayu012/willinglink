"use client";

// 用户自己的钱包，在他手机里的部分：小钥匙、刷脸、签字。规矩见 lib/stream/wallet/README.md。
// 要用到时才加载（动态 import），刷图不受影响。
import {
  startAuthentication,
  startRegistration,
} from "@simplewebauthn/browser";
import {
  type Address,
  bytesToHex,
  createClient,
  custom,
  type Hex,
  hexToBytes,
} from "viem";
import {
  toCoinbaseSmartAccount,
  toWebAuthnAccount,
  type WebAuthnAccount,
} from "viem/account-abstraction";
import { arbitrum, base, mainnet, optimism, polygon } from "viem/chains";
import {
  ALLOWANCES,
  type Allow,
  allowTypedData,
  bridgeData,
  cashOutData,
  createCode,
  OTHERS,
  moveData,
  operation,
  operationHash,
  type Payee,
  spendData,
} from "@/lib/stream/wallet/shared";
import { CASH_OUT_FEE } from "@/lib/stream/credit/prices";

const b64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
const buffer = (bytes: Uint8Array) => new Uint8Array(bytes).buffer;
const random = (bytes: number) =>
  bytesToHex(crypto.getRandomValues(new Uint8Array(bytes)));

export async function call<T>(body: object): Promise<T | null> {
  try {
    const res = await fetch("/api/stream/wallet", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

// ---- 小钥匙：存在这台设备的浏览器里，网页里的程序只能用它签字，看不到也拿不走 ----

type Pocket = {
  keys: CryptoKeyPair;
  publicKey: Hex;
  address: Address;
  company: Address;
  allow: Allow | null;
};
function shelf<T>(
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open("wl-wallet", 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore("pocket");
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const base = opening.result;
      const asked = work(
        base.transaction("pocket", mode).objectStore("pocket")
      );
      asked.onsuccess = () => {
        base.close();
        resolve(asked.result);
      };
      asked.onerror = () => {
        base.close();
        reject(asked.error);
      };
    };
  });
}
const keep = (pocket: Pocket) =>
  shelf("readwrite", (s) => s.put(pocket, "mine"));

/** 这台设备有没有小钥匙 */
export async function myPocket(): Promise<Pocket | null> {
  return (
    (await shelf<Pocket | undefined>("readonly", (s) => s.get("mine")).catch(
      () => undefined
    )) ?? null
  );
}

/**
 * 没有就悄悄起一把，登记好收款地址。他什么都不用做（老板 2026-12-21：全程无感）。
 * 钱包还没开通时返回 null。
 */
let making: Promise<Pocket | null> | null = null;
export function ensurePocket(visitor: string): Promise<Pocket | null> {
  making ??= (async () => {
    const had = await myPocket();
    const keys =
      had?.keys ??
      (await crypto.subtle.generateKey(
        { name: "ECDSA", namedCurve: "P-256" },
        false,
        ["sign", "verify"]
      ));
    // 浏览器给的公钥前面多一个字节，去掉
    const publicKey = bytesToHex(
      new Uint8Array(
        await crypto.subtle.exportKey("raw", keys.publicKey)
      ).slice(1)
    );
    const saved = await call<{ address?: Address; company?: Address }>({
      visitor,
      step: "pocket",
      publicKey,
    });
    if (!(saved?.address && saved.company)) {
      return null;
    }
    const pocket: Pocket = {
      keys,
      publicKey,
      address: saved.address,
      company: saved.company,
      allow: had?.allow ?? null,
    };
    await keep(pocket);
    return pocket;
  })()
    .catch(() => null)
    .finally(() => {
      making = null;
    });
  return making;
}

const N = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n;
const big = (bytes: Uint8Array) => BigInt(bytesToHex(bytes));
/** 合约只收 s 较小的那种写法 */
function lowS(rs: Uint8Array) {
  const s = big(rs.slice(32));
  return s > N / 2n
    ? new Uint8Array([
        ...rs.slice(0, 32),
        ...hexToBytes(`0x${(N - s).toString(16).padStart(64, "0")}`),
      ])
    : rs;
}

type Answer = {
  authenticatorData: Uint8Array;
  clientData: string;
  rs: Uint8Array;
};
/** 签字的人：小钥匙或脸。合约认的都是同一种格式。 */
function signer(
  publicKey: Hex,
  sign: (challenge: Uint8Array) => Promise<Answer>
): WebAuthnAccount {
  const account = toWebAuthnAccount({ credential: { id: "0", publicKey } });
  return {
    ...account,
    sign: async ({ hash }) => {
      const { authenticatorData, clientData, rs } = await sign(
        hexToBytes(hash)
      );
      return {
        signature: bytesToHex(lowS(rs)),
        webauthn: {
          authenticatorData: bytesToHex(authenticatorData),
          challengeIndex: clientData.indexOf('"challenge"'),
          clientDataJSON: clientData,
          typeIndex: clientData.indexOf('"type"'),
          userVerificationRequired: false,
        },
        raw: {} as never,
      };
    },
  };
}
const sha256 = async (bytes: Uint8Array) =>
  new Uint8Array(await crypto.subtle.digest("SHA-256", buffer(bytes)));

const pocketSigner = ({ keys, publicKey }: Pocket) =>
  signer(publicKey, async (challenge) => {
    const clientData = JSON.stringify({
      type: "webauthn.get",
      challenge: b64url(challenge),
      origin: window.location.origin,
      crossOrigin: false,
    });
    const text = new TextEncoder();
    const authenticatorData = new Uint8Array([
      ...(await sha256(text.encode(window.location.hostname))),
      5,
      0,
      0,
      0,
      0,
    ]);
    const signature = await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      keys.privateKey,
      buffer(
        new Uint8Array([
          ...authenticatorData,
          ...(await sha256(text.encode(clientData))),
        ])
      )
    );
    return { authenticatorData, clientData, rs: new Uint8Array(signature) };
  });

const fromB64url = (s: string) =>
  Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), (c) =>
    c.charCodeAt(0)
  );
/** 手机给的签名是另一种写法（DER），拆成两个数 */
function fromDer(der: Uint8Array) {
  const part = (at: number): [Uint8Array, number] => {
    const length = der[at + 1];
    const raw = der.slice(at + 2, at + 2 + length);
    const out = new Uint8Array(32);
    const trimmed = raw.slice(Math.max(0, raw.length - 32));
    out.set(trimmed, 32 - trimmed.length);
    return [out, at + 2 + length];
  };
  const [r, next] = part(2);
  const [s] = part(next);
  return new Uint8Array([...r, ...s]);
}

export type Face = { address: Address; credential: string; publicKey: Hex };
/** 弹出 Face ID，让他签字 */
const faceSigner = (face: Face) =>
  signer(face.publicKey, async (challenge) => {
    const { response } = await startAuthentication({
      optionsJSON: {
        challenge: b64url(challenge),
        allowCredentials: [{ id: face.credential, type: "public-key" }],
        rpId:
          window.location.hostname === "localhost"
            ? "localhost"
            : "willinglink.com",
        userVerification: "required",
      },
    });
    return {
      authenticatorData: fromB64url(response.authenticatorData),
      clientData: new TextDecoder().decode(fromB64url(response.clientDataJSON)),
      rs: fromDer(fromB64url(response.signature)),
    };
  });

/** 只借它的签字写法，不让它自己去问链上 */
const client = createClient({
  chain: polygon,
  transport: custom({ request: async () => "0x" }),
});
const account = (address: Address, owners: (WebAuthnAccount | Address)[]) =>
  toCoinbaseSmartAccount({ client, address, owners, version: "1.1" });

async function signOperation(
  address: Address,
  owners: (WebAuthnAccount | Address)[],
  callData: Hex,
  /** 别的链上：哪条链，钱包还没建时怎么建 */
  on?: { chainId: number; initCode: Hex }
) {
  const nonce = random(16);
  const op = operation(address, callData, nonce, on?.initCode);
  const wallet = await toCoinbaseSmartAccount({
    client: on ? clientOn(on.chainId) : client,
    address,
    owners,
    version: "1.1",
  });
  const signature = await wallet.signUserOperation({
    ...op,
    signature: undefined,
  } as never);
  return { nonce, signature, hash: operationHash(op) };
}

const CHAINS = [base, arbitrum, mainnet, optimism];
const clientOn = (chainId: number) =>
  createClient({
    chain: CHAINS.find((c) => c.id === chainId) ?? polygon,
    transport: custom({ request: async () => "0x" }),
  });

export type Away = {
  chain: number;
  name: string;
  units: string;
  build: boolean;
  home: Address;
};
/** 别的链上来的钱：小钥匙签一单，搬回 Polygon。不刷脸，他感觉不到。 */
export async function moveHome(visitor: string, away: Away) {
  const pocket = await myPocket();
  const other = OTHERS.find((o) => o.id === away.chain);
  if (!(pocket && other)) {
    return false;
  }
  const units = BigInt(away.units);
  const { nonce, signature } = await signOperation(
    pocket.address,
    [pocketSigner(pocket)],
    bridgeData(other, away.home, units),
    {
      chainId: other.id,
      initCode: away.build ? createCode([pocket.publicKey]) : "0x",
    }
  );
  const reply = await call<{ ok: boolean }>({
    visitor,
    step: "home",
    pocket: pocket.address,
    chain: other.id,
    units: away.units,
    signed: { nonce, signature },
  });
  return Boolean(reply?.ok);
}

/** 用小钥匙签一笔付款。不刷脸，他感觉不到。 */
export async function signPayment(payees: Payee[]) {
  const pocket = await myPocket();
  if (!pocket) {
    return null;
  }
  const { nonce, signature } = await signOperation(
    pocket.address,
    [pocketSigner(pocket)],
    spendData(pocket.allow, payees)
  );
  return { nonce, signature };
}
export { type Payee } from "@/lib/stream/wallet/shared";

// ---- 刷脸 ----

const passkey = async (body: object) => {
  const res = await fetch("/api/stream/passkey", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return await res.json();
};

export type Ready = {
  face: Face | null;
  options: unknown;
  pocket: Pocket;
  /** 这台设备能不能用手机解锁（Face ID、指纹、锁屏密码）。不能就用简易钱包 */
  unlock: boolean;
};
/** 充值页一打开就先备好：点下去马上能弹出 Face ID，中间不隔着网络。 */
export async function prepare(visitor: string): Promise<Ready | null> {
  const [found, pocket, unlock] = await Promise.all([
    call<{ off?: boolean; open?: boolean; face?: Face | null }>({
      visitor,
      step: "face",
    }),
    ensurePocket(visitor),
    PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable?.().catch(
      () => false
    ) ?? false,
  ]);
  // 付网费的账户空了：现在充进来也花不出去，先不让充
  if (!(found?.open && pocket) || found.off) {
    return null;
  }
  return {
    pocket,
    unlock: Boolean(unlock),
    face: found.face ?? null,
    options: found.face
      ? null
      : await passkey({ visitor, step: "save-options" }),
  };
}

/** 有刷脸钱包就直接用；没有就刷一下脸开一个。 */
export async function openWallet(
  visitor: string,
  ready: Ready
): Promise<Face | null> {
  if (ready.face) {
    return ready.face;
  }
  const response = await startRegistration({
    optionsJSON: ready.options as Parameters<
      typeof startRegistration
    >[0]["optionsJSON"],
  });
  const { ok } = await passkey({ visitor, step: "save", response });
  const found = ok
    ? await call<{ face?: Face | null }>({ visitor, step: "face" })
    : null;
  return found?.face ?? null;
}

/** 刷脸答应：这台设备最多花 cents，花完再问。 */
export async function allow(
  visitor: string,
  face: Face,
  // 早就备好的：从他点下去到弹出 Face ID，中间不能再隔着网络，不然 iPhone 不认
  pocket: Pocket,
  cents: number
) {
  const told: Allow = {
    account: face.address,
    spender: pocket.address,
    cents,
    // 往前一天：各人手机的钟不一样准
    start: Math.floor(Date.now() / 1000) - 86_400,
    salt: random(32),
  };
  const wallet = await account(face.address, [faceSigner(face), ALLOWANCES]);
  const signature = await wallet.signTypedData(allowTypedData(told));
  const saved = await call<{ ok: boolean }>({
    visitor,
    step: "allow",
    pocket: pocket.address,
    cents,
    start: told.start,
    salt: told.salt,
    signature,
  });
  if (!saved?.ok) {
    return false;
  }
  await keep({ ...pocket, allow: told });
  return true;
}

/** 把先收在小钥匙那边的钱，收进刷脸钱包。不用再刷脸。 */
export async function collect(visitor: string, face: Face, cents: number) {
  const pocket = await myPocket();
  if (!pocket || cents < 1) {
    return false;
  }
  const { nonce, signature } = await signOperation(
    pocket.address,
    [pocketSigner(pocket)],
    moveData({ to: face.address, cents })
  );
  const reply = await call<{ ok: boolean }>({
    visitor,
    step: "collect",
    pocket: pocket.address,
    cents,
    signed: { nonce, signature },
  });
  return Boolean(reply?.ok);
}

/** 简易钱包（没有刷脸）：用这台浏览器的小钥匙，把钱转到他自己别处的钱包。 */
export async function sendOutPocket(
  visitor: string,
  to: Address,
  cents: number
) {
  const pocket = await myPocket();
  if (!pocket) {
    return false;
  }
  const { nonce, signature } = await signOperation(
    pocket.address,
    [pocketSigner(pocket)],
    cashOutData(to, cents, pocket.company, CASH_OUT_FEE)
  );
  const reply = await call<{ ok: boolean }>({
    visitor,
    step: "send",
    pocket: pocket.address,
    to,
    cents,
    signed: { nonce, signature },
  });
  return Boolean(reply?.ok);
}

/** 刷脸，把钱转到他自己别处的钱包。 */
export async function sendOut(
  visitor: string,
  face: Face,
  to: Address,
  cents: number
) {
  const pocket = await myPocket();
  if (!pocket) {
    return false;
  }
  const { nonce, signature } = await signOperation(
    face.address,
    [faceSigner(face), ALLOWANCES],
    cashOutData(to, cents, pocket.company, CASH_OUT_FEE)
  );
  const reply = await call<{ ok: boolean }>({
    visitor,
    step: "send",
    pocket: pocket.address,
    to,
    cents,
    signed: { nonce, signature },
  });
  return Boolean(reply?.ok);
}
