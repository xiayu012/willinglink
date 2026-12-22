import "server-only";

// 充值：向 Coinbase 要一个付款窗口的地址。手机、邮箱、银行卡都在它的窗口里填，我们碰不到。
// 买到的 USDC 直接进他自己的钱包，不经过我们。
import { createHmac, createPrivateKey, randomBytes, sign } from "node:crypto";
import { db } from "../person";
import { faceOf, type Method, pocketOf } from ".";

const HOST = "api.cdp.coinbase.com";
const PATH = "/platform/v2/onramp/sessions";
const b64 = (v: string | Uint8Array) =>
  (typeof v === "string" ? Buffer.from(v) : Buffer.from(v)).toString(
    "base64url"
  );

/** STREAM_CDP_KEY_ID、STREAM_CDP_KEY_SECRET：Coinbase 开发者账户里建的钥匙（Ed25519）。 */
function token(path = PATH, method = "POST", host = HOST): string {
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
      uris: [`${method} ${host}${path}`],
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

/**
 * Apple Pay 不注册 Coinbase 也能付（老板 2026-12-22）：Coinbase 的“内嵌订单”。
 * 我们在页面里放一个 Coinbase 的小窗口，手机号、邮箱、验证码、Apple Pay 都在它里面，我们碰不到。
 * STREAM_ONRAMP_ORDERS：sandbox = 测试（从不扣钱，只能在 localhost 上显示），live = 正式（要 Coinbase 批准、登记域名），
 * 没设 = 还用原来那种要登录 Coinbase 的付款窗口。
 */
const ORDERS = "/platform/v2/onramp/orders";
export const ordersMode = () => {
  const mode = process.env.STREAM_ONRAMP_ORDERS?.trim();
  return mode === "sandbox" || mode === "live" ? mode : null;
};
async function applePayOrder(
  visitor: string,
  cents: number,
  to: string,
  request: Request
): Promise<string> {
  const mode = ordersMode();
  const ip = request.headers.get("x-real-ip");
  const res = await fetch(`https://${HOST}${ORDERS}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token(ORDERS)}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      paymentAmount: (cents / 100).toFixed(2),
      paymentCurrency: "USD",
      purchaseCurrency: "USDC",
      paymentMethod: "GUEST_CHECKOUT_APPLE_PAY",
      destinationAddress: to,
      destinationNetwork: "polygon",
      // 测试单：前面加 sandbox-，Coinbase 就不真扣钱
      partnerUserRef: `${mode === "sandbox" ? "sandbox-" : ""}${visitor}`,
      // 正式的要写我们登记过的域名；测试单 Coinbase 只许在 localhost 上显示，不用写
      ...(mode === "live" ? { domain: new URL(request.url).hostname } : {}),
      ...(ip ? { clientIp: ip } : {}),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });
  const data = await res.json().catch(() => null);
  const url = data?.paymentLink?.url;
  if (!res.ok || typeof url !== "string") {
    throw new Error(
      `coinbase order ${res.status} ${String(data?.errorMessage ?? data?.errorType ?? "").slice(0, 200)}`
    );
  }
  return mode === "sandbox" ? `${url}&useApplePaySandbox=true` : url;
}

export async function topUpUrl(
  visitor: string,
  cents: number,
  method: Method,
  request: Request,
  /** 没有刷脸钱包的（简易钱包）：钱打到这台浏览器的小钥匙钱包 */
  pocketAddress: string | null = null
): Promise<{ url: string; embed: boolean }> {
  const sql = db();
  const [face, pocket] = await Promise.all([
    faceOf(sql, visitor),
    pocketAddress ? pocketOf(sql, visitor, pocketAddress) : null,
  ]).finally(() => sql.end());
  const to = face?.address ?? pocket?.address;
  if (!to) {
    throw new Error("no wallet yet");
  }
  if (method === "apple" && ordersMode()) {
    return {
      url: await applePayOrder(visitor, cents, to, request),
      embed: true,
    };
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
  return { url: window.href, embed: false };
}

// ---- 提现：Coinbase 帮他卖成美元（Offramp，老板 2026-12-22：点一下跳过去，别让他复制粘贴） ----
// 他在 Coinbase 的窗口里登录、选卖多少、选进银行卡还是 PayPal；身份也是 Coinbase 认证。
// 点完回到我们页面（redirectUrl 要在 Coinbase 开发者后台登记），我们问 Coinbase 要“往哪个地址送多少”，
// 再由他自己的钱包签字送过去（刷脸，或者这台浏览器的小钥匙）。钱不经过我们。
const OLD = "api.developer.coinbase.com";

/** 给 Coinbase 的“这是谁”：不直接给我们的访客编号（那是他在本站的唯一凭证），给一个打乱过的 */
const refOf = (visitor: string) =>
  createHmac("sha256", process.env.STREAM_CDP_KEY_ID?.trim() || "stream")
    .update(`sell:${visitor}`)
    .digest("hex")
    .slice(0, 32);

/** 卖币窗口的网址。地址是他自己的钱包 */
export async function cashOutUrl(
  visitor: string,
  back: string,
  pocketAddress: string | null = null
): Promise<{ url: string }> {
  const sql = db();
  const [face, pocket] = await Promise.all([
    faceOf(sql, visitor),
    pocketAddress ? pocketOf(sql, visitor, pocketAddress) : null,
  ]).finally(() => sql.end());
  const from = face?.address ?? pocket?.address;
  if (!from) {
    throw new Error("no wallet yet");
  }
  const path = "/onramp/v1/token";
  const res = await fetch(`https://${OLD}${path}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token(path, "POST", OLD)}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      addresses: [{ address: from, blockchains: ["polygon"] }],
      assets: ["USDC"],
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || typeof data?.token !== "string") {
    throw new Error(
      `coinbase sell token ${res.status} ${String(data?.message ?? "").slice(0, 200)}`
    );
  }
  const url = new URL("https://pay.coinbase.com/v3/sell/input");
  url.searchParams.set("sessionToken", data.token);
  url.searchParams.set("partnerUserRef", refOf(visitor));
  url.searchParams.set("redirectUrl", back);
  url.searchParams.set("defaultAsset", "USDC");
  url.searchParams.set("defaultNetwork", "polygon");
  return { url: url.href };
}

export type Sell = {
  to: string;
  cents: number;
  network: string;
  asset: string;
};
/**
 * 他在 Coinbase 点了“卖”以后：往哪个地址送、送多少。没有就是 null。
 * 只认一小时内、从他自己钱包卖的、整分钱的 USDC（Polygon）单子。
 */
export async function cashOutOrder(
  visitor: string,
  pocketAddress: string | null = null
): Promise<Sell | null> {
  const sql = db();
  const [face, pocket] = await Promise.all([
    faceOf(sql, visitor),
    pocketAddress ? pocketOf(sql, visitor, pocketAddress) : null,
  ]).finally(() => sql.end());
  const mine = (face?.address ?? pocket?.address ?? "").toLowerCase();
  if (!mine) {
    return null;
  }
  const path = `/onramp/v1/sell/user/${refOf(visitor)}/transactions`;
  const res = await fetch(`https://${OLD}${path}?page_size=1`, {
    headers: { authorization: `Bearer ${token(path, "GET", OLD)}` },
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });
  const data = await res.json().catch(() => null);
  const t = data?.transactions?.[0];
  const amount = Number(t?.sell_amount?.value ?? t?.sell_amount);
  const to = t?.to_address ?? t?.toAddress;
  const from = String(t?.from_address ?? t?.fromAddress ?? "").toLowerCase();
  const at = Date.parse(String(t?.created_at ?? t?.createdAt ?? ""));
  if (
    !res.ok ||
    from !== mine ||
    !(Date.now() - at < 3_600_000) ||
    Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-6 ||
    t?.status !== "TRANSACTION_STATUS_STARTED" ||
    !/usdc/i.test(String(t?.asset ?? "")) ||
    !/polygon/i.test(String(t?.network ?? "")) ||
    typeof to !== "string" ||
    !Number.isFinite(amount)
  ) {
    return null;
  }
  return {
    to,
    cents: Math.round(amount * 100),
    network: String(t.network ?? ""),
    asset: String(t.asset ?? ""),
  };
}
