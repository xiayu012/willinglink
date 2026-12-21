import "server-only";

// 密保题：从 9 张里挑出 3 张他点过赞的、看了很久的或自己发布的，两轮。
import { hostedUrl } from "../recipe/image-host";
import { db, guess, type Look, merge, numbers, type Sql } from ".";

const RIGHT = 3;
const SHOWN = 9;

export type Round = {
  ask: "liked" | "seen";
  pictures: { id: string; src: string }[];
};
type Stored = { ask: Round["ask"]; right: string[]; shown: string[] };

/** 谁都能看的图：画好了、没撤下，场记板做的要发布过。 */
const open = (sql: Sql) => sql`
  exists (select 1 from stream.image i where i.artifact_id = a.id)
  and not exists (select 1 from stream.moderation m where m.artifact_id = a.id and m.hidden_at is not null)
  and not exists (select 1 from stream.scene s where s.id = a.id and s.published_at is null)`;

async function make(
  sql: Sql,
  owner: string,
  dwell: number
): Promise<Stored[] | null> {
  // 看过又划走的不算；点赞和自己发布的放一起，看得久的另算。
  const liked = await sql<{ id: string }[]>`
    select a.id::text from stream.artifact a
    where (exists (select 1 from stream.judgment j where j.artifact_id = a.id and j.visitor = ${owner} and j.liked)
        or exists (select 1 from stream.scene c where c.id = a.id and c.visitor = ${owner}))
      and ${open(sql)}
    order by random() limit ${RIGHT * 2}`;
  const taken = liked.map((r) => r.id);
  const seen = await sql<{ id: string }[]>`
    select a.id::text from stream.artifact a join (
      select artifact_id, max(dwell_ms) as ms from stream.judgment
      where visitor = ${owner} group by 1 having max(dwell_ms) >= ${dwell}
      order by ms desc limit 40) j on j.artifact_id = a.id
    where a.id <> all(${taken}::uuid[]) and ${open(sql)}
    order by random() limit ${RIGHT * 2}`;
  const rounds: Omit<Stored, "shown">[] = [];
  for (const [ask, ids] of [
    ["liked", taken],
    ["seen", seen.map((r) => r.id)],
  ] as const) {
    for (let at = 0; at + RIGHT <= ids.length && rounds.length < 2; at += RIGHT) {
      rounds.push({ ask, right: ids.slice(at, at + RIGHT) });
    }
  }
  if (rounds.length < 2) {
    return null;
  }
  // 陪衬：他从没见过的。
  const others = await sql<{ id: string }[]>`
    select id from (
      select a.id::text as id from stream.artifact a
      where not exists (select 1 from stream.served s where s.artifact_id = a.id and s.visitor = ${owner})
        and not exists (select 1 from stream.judgment j where j.artifact_id = a.id and j.visitor = ${owner})
        and a.owner <> ${owner} and ${open(sql)}
      order by a.created_at desc limit 600) x
    order by random() limit ${(SHOWN - RIGHT) * 2}`;
  if (others.length < (SHOWN - RIGHT) * 2) {
    return null;
  }
  return rounds.map((r, i) => {
    const fill = others
      .slice(i * (SHOWN - RIGHT), (i + 1) * (SHOWN - RIGHT))
      .map((o) => o.id);
    // 编号是随机的，按编号排就等于打乱。
    return { ...r, shown: [...r.right, ...fill].sort() };
  });
}

/** 今天还能不能答：来答的人、同一个网络、被问到的老用户，各有上限。 */
async function spent(sql: Sql, visitor: string, look: Look, owner: string) {
  const n = numbers();
  const [row] = await sql<{ mine: number; theirs: number }[]>`
    select count(*) filter (where visitor = ${visitor} or net = ${look.net})::int as mine,
      count(*) filter (where owner = ${owner})::int as theirs
    from stream.quiz_try where not right_ and created_at > now() - interval '1 day'`;
  return !n || row.mine >= n.wrong || row.theirs >= n.ownerWrong;
}

/** 给像是老用户的他出题。出不了就是 null。 */
export async function quizFor(
  visitor: string,
  look: Look
): Promise<{ id: string; rounds: Round[] } | null> {
  const n = numbers();
  const sql = db();
  try {
    for (const owner of n ? await guess(sql, visitor, look) : []) {
      if (await spent(sql, visitor, look, owner)) {
        continue;
      }
      let [quiz] = await sql<{ id: string; rounds: Stored[] }[]>`
        select id::text, rounds from stream.quiz where owner = ${owner} and day = current_date`;
      if (!quiz) {
        const rounds = await make(sql, owner, n?.dwell ?? 0);
        if (!rounds) {
          continue;
        }
        [quiz] = await sql<{ id: string; rounds: Stored[] }[]>`
          insert into stream.quiz (owner, day, rounds) values (${owner}, current_date, ${sql.json(rounds)})
          on conflict (owner, day) do update set owner = excluded.owner
          returning id::text, rounds`;
      }
      return {
        id: quiz.id,
        rounds: quiz.rounds.map(({ ask, shown }) => ({
          ask,
          pictures: shown.map((id) => ({
            id,
            src: hostedUrl(id) ?? `/api/stream/img/${id}`,
          })),
        })),
      };
    }
    return null;
  } finally {
    await sql.end();
  }
}

/** 两轮一起判。对了就合并，返回原来的编号；wrong 是错了，还能不能再试看 again。 */
export async function answerQuiz(
  visitor: string,
  look: Look,
  id: string,
  picks: string[][]
): Promise<{ visitor: string } | { again: boolean }> {
  const sql = db();
  try {
    const [quiz] = await sql<{ owner: string; rounds: Stored[] }[]>`
      select owner, rounds from stream.quiz
      where id = ${id} and created_at > now() - interval '1 day'`;
    // 只能答系统刚才给他出的那个人的题。
    if (
      !quiz ||
      !(await guess(sql, visitor, look)).includes(quiz.owner) ||
      (await spent(sql, visitor, look, quiz.owner))
    ) {
      return { again: false };
    }
    const right =
      picks.length === quiz.rounds.length &&
      quiz.rounds.every(
        (r, i) =>
          new Set(picks[i]).size === r.right.length &&
          r.right.every((p) => picks[i].includes(p))
      );
    await sql`insert into stream.quiz_try (quiz, owner, visitor, net, right_)
      values (${id}, ${quiz.owner}, ${visitor}, ${look.net}, ${right})`;
    if (!right) {
      return { again: !(await spent(sql, visitor, look, quiz.owner)) };
    }
    await merge(sql, visitor, quiz.owner, "quiz");
    return { visitor: quiz.owner };
  } finally {
    await sql.end();
  }
}
