import "server-only";

// 充值：向 Coinbase 要一个付款窗口的地址。手机、邮箱、银行卡都在它的窗口里填，我们碰不到。
// 买到的 USDC 直接进他自己的钱包，不经过我们。
import { createPrivateKey, randomBytes, sign } from "node:crypto";
import { db } from "../person";
import { faceOf, type Method, pocketOf } from ".";

const HOST = "api.cdp.coinbase.com";
const PATH = "/platform/v2/onramp/sessions";
const b64 = (v: string | Uint8Array) =>
  (typeof v === "string" ? Buffer.from(v) : Buffer.from(v)).toString(
    "base64url"
  );

/** STREAM_CDP_KEY_ID、STREAM_CDP_KEY_SECRET：Coinbase 开发者账户里建的钥匙（Ed25519）。 */
function token(): string {
  const id = process.env.STREAM_CDP_KEY_ID?.trim();
  const secret = process.env.STREAM_CDP_KEY_SECRET?.trim();
  if (!(id && secret)) {
    throw new Error("top up is not set up");
  }
  const raw = Buffer.from(secret, "base64");
  const key = createPrivateKey({
    format: "jwk",
    key: {
      kty: "OKP",
      crv: "Ed25519",
      d: b64(raw.subarray(0, 32)),
      x: b64(raw.subarray(32, 64)),
    },
  });
  const now = Math.floor(Date.now() / 1000);
  const head = b64(
    JSON.stringify({
      alg: "EdDSA",
      typ: "JWT",
      kid: id,
      nonce: randomBytes(16).toString("hex"),
    })
  );
  const claims = b64(
    JSON.stringify({
      sub: id,
      iss: "cdp",
      aud: ["cdp_service"],
      nbf: now,
      exp: now + 120,
      uris: [`POST ${HOST}${PATH}`],
    })
  );
  return `${head}.${claims}.${b64(sign(null, Buffer.from(`${head}.${claims}`), key))}`;
}

const NAMES: Record<Method, string> = {
  apple: "APPLE_PAY",
  google: "GOOGLE_PAY",
  card: "CARD",
  bank: "ACH_BANK_ACCOUNT",
};
export const isMethod = (v: unknown): v is Method =>
  typeof v === "string" && Object.hasOwn(NAMES, v);

export async function topUpUrl(
  visitor: string,
  cents: number,
  method: Method,
  request: Request,
  /** 没有刷脸钱包的（简易钱包）：钱打到这台浏览器的小钥匙钱包 */
  pocketAddress: string | null = null
): Promise<string> {
  const sql = db();
  const [face, pocket] = await Promise.all([
    faceOf(sql, visitor),
    pocketAddress ? pocketOf(sql, visitor, pocketAddress) : null,
  ]).finally(() => sql.end());
  const to = face?.address ?? pocket?.address;
  if (!to) {
    throw new Error("no wallet yet");
  }
  const ip = request.headers.get("x-real-ip");
  const res = await fetch(`https://${HOST}${PATH}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token()}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      destinationAddress: to,
      destinationNetwork: "polygon",
      purchaseCurrency: "USDC",
      paymentCurrency: "USD",
      paymentAmount: (cents / 100).toFixed(2),
      ...(ip ? { clientIp: ip } : {}),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });
  const data = await res.json().catch(() => null);
  const url = data?.session?.onrampUrl;
  if (!res.ok || typeof url !== "string") {
    throw new Error(`coinbase ${res.status} ${data?.errorType ?? ""}`);
  }
  const window = new URL(url);
  window.searchParams.set("defaultPaymentMethod", NAMES[method]);
  return window.href;
}
