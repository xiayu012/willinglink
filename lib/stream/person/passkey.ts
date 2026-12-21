import "server-only";

// Face ID / 指纹。手机自己认人，我们只存公钥、只收签名。
import {
  type AuthenticationResponseJSON,
  type AuthenticatorTransportFuture,
  generateAuthenticationOptions,
  generateRegistrationOptions,
  type RegistrationResponseJSON,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from "@simplewebauthn/server";
import { decodeCredentialPublicKey } from "@simplewebauthn/server/helpers";
import { db, merge, type Sql } from ".";

/** 能开钱包的那种钥匙（P-256）的 x、y；别的种类是 null。 */
export function pointOf(cose: Uint8Array): Uint8Array | null {
  const key = decodeCredentialPublicKey(new Uint8Array(cose)) as unknown as Map<
    number,
    unknown
  >;
  const [x, y] = [key.get(-2), key.get(-3)] as (Uint8Array | undefined)[];
  return key.get(3) === ES256 && x?.length === 32 && y?.length === 32
    ? new Uint8Array([...x, ...y])
    : null;
}
/** 钱包的合约只认这一种，新存的都用它 */
const ES256 = -7;

/** 只认自己的网站。本地开发时是 localhost。 */
function site(request: Request) {
  const url = new URL(request.url);
  const host = (request.headers.get("host") ?? url.host).split(":")[0];
  if (process.env.NODE_ENV !== "production" && host === "localhost") {
    return {
      rpID: "localhost",
      origin: `http://${request.headers.get("host")}`,
    };
  }
  return {
    rpID: "willinglink.com",
    origin: ["https://willinglink.com", "https://www.willinglink.com"],
  };
}

async function hand(sql: Sql, challenge: string, visitor: string) {
  await sql`delete from stream.passkey_challenge where created_at < now() - interval '1 hour'`;
  await sql`insert into stream.passkey_challenge (challenge, visitor) values (${challenge}, ${visitor})`;
}

/** 一次性：用掉就没了，十分钟作废。 */
const take = (sql: Sql, visitor: string) => async (challenge: string) => {
  const rows = await sql`delete from stream.passkey_challenge
    where challenge = ${challenge} and visitor = ${visitor}
      and created_at > now() - interval '10 minutes' returning challenge`;
  return rows.length === 1;
};

export async function saveOptions(request: Request, visitor: string) {
  const sql = db();
  try {
    const had = await sql<{ id: string; public_key: Uint8Array }[]>`
      select id, public_key from stream.passkey where visitor = ${visitor}`;
    const options = await generateRegistrationOptions({
      rpName: "WillingLink",
      rpID: site(request).rpID,
      userName: "My WillingLink pictures",
      supportedAlgorithmIDs: [ES256],
      // 开不了钱包的旧钥匙不算有，让他能再存一把
      excludeCredentials: had
        .filter((k) => pointOf(k.public_key))
        .map(({ id }) => ({ id })),
      authenticatorSelection: {
        residentKey: "required",
        userVerification: "required",
      },
    });
    await hand(sql, options.challenge, visitor);
    return options;
  } finally {
    await sql.end();
  }
}

export async function save(
  request: Request,
  visitor: string,
  response: RegistrationResponseJSON
): Promise<boolean> {
  const { rpID, origin } = site(request);
  const sql = db();
  try {
    const { verified, registrationInfo } = await verifyRegistrationResponse({
      response,
      expectedChallenge: take(sql, visitor),
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
    });
    if (!(verified && registrationInfo)) {
      return false;
    }
    const { id, publicKey, counter, transports } = registrationInfo.credential;
    await sql`insert into stream.passkey (id, visitor, public_key, counter, transports)
      values (${id}, ${visitor}, ${Buffer.from(publicKey)}, ${counter}, ${transports ?? []})
      on conflict (id) do nothing`;
    return true;
  } finally {
    await sql.end();
  }
}

export async function openOptions(request: Request, visitor: string) {
  const sql = db();
  try {
    const options = await generateAuthenticationOptions({
      rpID: site(request).rpID,
      userVerification: "required",
    });
    await hand(sql, options.challenge, visitor);
    return options;
  } finally {
    await sql.end();
  }
}

/** 是本人：把这个浏览器并过去，返回他原来的编号。 */
export async function openWith(
  request: Request,
  visitor: string,
  response: AuthenticationResponseJSON
): Promise<string | null> {
  const { rpID, origin } = site(request);
  const sql = db();
  try {
    const [key] = await sql<
      {
        id: string;
        visitor: string;
        public_key: Uint8Array;
        counter: string;
        transports: AuthenticatorTransportFuture[];
      }[]
    >`select id, visitor, public_key, counter, transports from stream.passkey where id = ${response.id}`;
    if (!key) {
      return null;
    }
    const { verified, authenticationInfo } = await verifyAuthenticationResponse({
      response,
      expectedChallenge: take(sql, visitor),
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
      credential: {
        id: key.id,
        publicKey: new Uint8Array(key.public_key),
        counter: Number(key.counter),
        transports: key.transports,
      },
    });
    if (!verified) {
      return null;
    }
    await sql`update stream.passkey
      set counter = ${authenticationInfo.newCounter}, used_at = now() where id = ${key.id}`;
    await merge(sql, visitor, key.visitor, "passkey");
    return key.visitor;
  } finally {
    await sql.end();
  }
}
