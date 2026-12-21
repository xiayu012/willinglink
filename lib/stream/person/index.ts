import "server-only";

// 不登录，但认得他。规矩见 README.md。
import { createHmac } from "node:crypto";
import postgres from "postgres";
import { hostedUrl } from "../recipe/image-host";

export function db() {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) {
    throw new Error("Stream storage is unavailable");
  }
  return postgres(url, { max: 1, idle_timeout: 5 });
}
export type Sql = ReturnType<typeof db>;

export const VISITOR = /^[a-z0-9-]{8,40}$/;
/** 自己人测试用的编号，不拿来猜 */
const TESTERS = "^(claude|robot|__)";

type Numbers = {
  /** 各项对上了加几分 */
  net: number;
  place: number;
  model: number;
  screen: number;
  lang: number;
  tz: number;
  /** 够几分才问 */
  need: number;
  /** 看了多少毫秒算“看了很久” */
  dwell: number;
  /** 一天里，一个来答题的人最多错几次；一个老用户的题最多被答错几次 */
  wrong: number;
  ownerWrong: number;
  /** 打乱 IP 用的随机串 */
  salt: string;
};

/** 猜人、出题用的数字。没配好就是 null：不猜、不出题。 */
export function numbers(): Numbers | null {
  try {
    const n = JSON.parse(process.env.STREAM_KNOW ?? "") as Numbers;
    const keys = [
      "net",
      "place",
      "model",
      "screen",
      "lang",
      "tz",
      "need",
      "dwell",
      "wrong",
      "ownerWrong",
    ] as const;
    return keys.every((k) => Number.isFinite(n[k])) && n.salt ? n : null;
  } catch {
    return null;
  }
}

export type Look = {
  net: string | null;
  place: string | null;
  model: string | null;
  screen: string | null;
  lang: string | null;
  tz: string | null;
};

const short = (v: unknown) =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, 60) : null;

/** 他这次来的样子。IP 只留前半段，还打乱了，看不出原来是什么。 */
export function lookOf(request: Request, told: unknown): Look {
  const h = request.headers;
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? "";
  const front = ip.includes(":")
    ? ip.split(":").slice(0, 3).join(":")
    : ip.split(".").slice(0, 3).join(".");
  const key = numbers()?.salt;
  const t = (told && typeof told === "object" ? told : {}) as Record<
    string,
    unknown
  >;
  const city = h.get("x-vercel-ip-city");
  return {
    net:
      front.length > 4 && key
        ? createHmac("sha256", key).update(front).digest("hex").slice(0, 24)
        : null,
    place: city
      ? short(
          `${h.get("x-vercel-ip-country")}/${h.get("x-vercel-ip-country-region")}/${city}`
        )
      : null,
    model: short(t.model),
    screen: short(t.screen),
    lang: short(t.lang),
    tz: short(t.tz),
  };
}

export async function remember(visitor: string, look: Look) {
  const sql = db();
  try {
    await sql`insert into stream.trace ${sql({ visitor, ...look })}
      on conflict (visitor) do update set
        net = excluded.net, place = excluded.place, model = excluded.model,
        screen = excluded.screen, lang = excluded.lang, tz = excluded.tz, last_at = now()`;
  } finally {
    await sql.end();
  }
}

/** 像哪些老用户，最像的在前。只有攒过东西的才算。 */
export async function guess(
  sql: Sql,
  visitor: string,
  look: Look
): Promise<string[]> {
  const n = numbers();
  if (!n) {
    return [];
  }
  const rows = await sql<{ visitor: string }[]>`
    select visitor from (
      select t.visitor, t.last_at,
        (case when t.net = ${look.net} then ${n.net}::float8 else 0 end)
        + (case when t.place = ${look.place} then ${n.place}::float8 else 0 end)
        + (case when t.model = ${look.model} then ${n.model}::float8 else 0 end)
        + (case when t.screen = ${look.screen} then ${n.screen}::float8 else 0 end)
        + (case when t.lang = ${look.lang} then ${n.lang}::float8 else 0 end)
        + (case when t.tz = ${look.tz} then ${n.tz}::float8 else 0 end) as score
      from stream.trace t
      where t.visitor <> ${visitor} and t.visitor !~ ${TESTERS}
        and (t.net = ${look.net} or t.place = ${look.place})
    ) s
    where score >= ${n.need}
      and (exists (select 1 from stream.judgment j where j.visitor = s.visitor and j.liked)
        or exists (select 1 from stream.scene c where c.visitor = s.visitor and c.about <> 'declined')
        or exists (select 1 from stream.passkey p where p.visitor = s.visitor))
    order by score desc, last_at desc limit 5`;
  return rows.map((r) => r.visitor);
}

export type Kept = {
  likes: string[];
  scenes: {
    id: string;
    source: string | null;
    words: string;
    at: number;
    state: "drawing" | "ready";
    src?: string;
    published: boolean;
  }[];
};

/** 他攒下的东西，放回浏览器里用。只给确认是本人的。 */
export async function keptBy(sql: Sql, visitor: string): Promise<Kept> {
  const likes = await sql<{ id: string }[]>`
    select artifact_id::text as id from (
      select distinct on (artifact_id) artifact_id, liked, created_at
      from stream.judgment where visitor = ${visitor}
      order by artifact_id, id desc) j
    where liked order by created_at limit 2000`;
  const scenes = await sql<
    {
      id: string;
      source: string | null;
      words: string | null;
      at: Date;
      ready: boolean;
      published: boolean;
    }[]
  >`
    select * from (
      select s.id::text, s.source::text, s.words, s.created_at as at,
        i.artifact_id is not null as ready, s.published_at is not null as published
      from stream.scene s
      left join stream.image i on i.artifact_id = s.id
      where s.visitor = ${visitor} and s.about <> 'declined'
        and (i.artifact_id is not null or exists (
          select 1 from stream.job j where j.artifact_id = s.id and j.status in ('queued', 'running')))
        and not exists (select 1 from stream.moderation m
          where m.artifact_id = s.id and m.hidden_at is not null)
      order by s.created_at desc limit 200) x
    order by at`;
  return {
    likes: likes.map((l) => l.id),
    scenes: scenes.map((s) => ({
      id: s.id,
      source: s.source,
      words: s.words ?? "",
      at: s.at.getTime(),
      state: s.ready ? ("ready" as const) : ("drawing" as const),
      src: s.ready
        ? (hostedUrl(s.id) ?? `/api/stream/img/${s.id}`)
        : undefined,
      published: s.published,
    })),
  };
}

/** 确认是同一个人：把这个浏览器刚攒的并到原来的编号上。之后这个浏览器也用原来的编号。 */
export async function merge(
  sql: Sql,
  from: string,
  to: string,
  how: "passkey" | "quiz"
) {
  if (from === to) {
    return;
  }
  await sql.begin(async (tx) => {
    await tx`insert into stream.merge (from_visitor, to_visitor, how) values (${from}, ${to}, ${how})`;
    await tx`insert into stream.served (visitor, artifact_id, arm, created_at)
      select ${to}, artifact_id, arm, created_at from stream.served where visitor = ${from}
      on conflict do nothing`;
    await tx`update stream.judgment set visitor = ${to} where visitor = ${from}`;
    await tx`update stream.scene set visitor = ${to} where visitor = ${from}`;
    await tx`insert into stream.download (visitor, artifact_id, cents, gift_cents, creator_cents, tx, created_at)
      select ${to}, artifact_id, cents, gift_cents, creator_cents, tx, created_at from stream.download where visitor = ${from}
      on conflict do nothing`;
    await tx`delete from stream.download where visitor = ${from}`;
    await tx`update stream.job set visitor = ${to} where visitor = ${from}`;
    await tx`update stream.artifact set owner = ${to} where owner = ${from}`;
    await tx`update stream.artifact set maker = ${to} where maker = ${from}`;
    await tx`update stream.wallet set visitor = ${to} where visitor = ${from}`;
    await tx`update stream.passkey set visitor = ${to} where visitor = ${from}`;
    await tx`delete from stream.trace where visitor = ${from}`;
  });
}

const YEAR = 34_560_000;
const COOKIE = "wl_visitor";

export function cookieOf(request: Request): string | null {
  const found = request.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)wl_visitor=([a-z0-9-]{8,40})(?:;|$)/)?.[1];
  return found ?? null;
}

/** 服务器发的编号：浏览器清掉网页自己存的东西时，它还在。网页里的程序读不到它。 */
export const setCookie = (visitor: string) =>
  `${COOKIE}=${visitor}; Path=/api/stream; Max-Age=${YEAR}; HttpOnly; Secure; SameSite=Lax`;
