import "server-only";

import { formatWhen } from "@/lib/fretgone/board-meeting/rules";
import { withDb } from "@/lib/fretgone/violation/store";
import { byLink, byOwner, canHold, countOf, HOLD, inviteMail, joinUrl, LINK_NOTE, manyOf, notYet, passOnText, seenBy, whoAsks, wrote } from "@/workers/gmail/owner-survey.mjs";
import { costText, duesPick, homesOf, HOW, kindOf, NONE, pickLine, resultLine, statementOf, tierCost } from "@/workers/gmail/owner-survey-count.mjs";
import { type Answer, load, loadJoin, type Person } from "./actions";
import { adoptView, isDirector } from "./dues";
import { filesFor } from "./files";
import { pictureUrl } from "./pictures";

type Home = { home: string; unit: string; people: Person[] };

/** 一个人打开自己的链接看到的一切。业主只拿到自己那户的回答；总数要等董事会发出来才给他。 */
export async function loadSurvey(key: string) {
  return withDb(async (sql) => {
    const x = await load(sql, key);
    if (!x) return null;
    const { s, me, people, answers } = x;
    const homes = homesOf(people) as Home[];
    const count = countOf(s, homes, answers);
    const many = manyOf(s);
    // 只通知的：只给总数，哪一户打开过不带出服务器。
    const notice = kindOf(s).how === "read";
    const kind = kindOf(s), none = kind.how ? HOW[kind.how].no : NONE;
    const picks = (a?: Answer) => (a ? [a.choice, ...(many ? a.also : [])] : null);
    const choices = [...s.options.map((o, i) => ({ n: i + 1, text: o.text, cost: s.dues ? tierCost(Number(o.cost), s.dues.weights, me.home ?? "") : costText(o, homes.length), pic: o.pic ? pictureUrl(key, o.pic) : "" })), { n: 0, text: none, cost: "", pic: "" }];
    const late = s.stage === "open" && new Date(s.close_at) <= new Date();
    const shared = Boolean(s.shared_at);
    const base = { hoa: s.hoa_name, question: s.question, background: s.background, stage: s.stage, late, closes: s.close_text, closeAt: new Date(s.close_at).toISOString(), choices, many, shared, note: s.share_note || "",
      who: whoAsks(s), private: seenBy(s), notYet: notYet(s), ...kind, statement: statementOf(s), dues: s.dues ? { now: s.dues.now } : null, byOwner: byOwner(s), linkNote: byLink(s) ? LINK_NOTE : "", files: s.stage === "cancelled" ? [] : await filesFor(sql, key, s, people, me),
      // 业主之间互相拉：已经几户答了，大家都看得到。董事会发起的普通征询不给，免得跟风。
      turnout: !notice && (s.dues || byOwner(s)) ? { in: count.answered, of: count.homes } : null,
      // 能不能先不署名，以及几户写了才显示（owner-survey.mjs 开头第 11 条）。
      hold: canHold(s) ? { need: HOLD, wrote: wrote(answers) } : null };
    const result = { rows: count.rows, answered: count.answered, homes: count.homes, missing: count.missing, many, how: kind.how, named: kind.named, line: s.dues ? pickLine(duesPick(s.options, count)) : resultLine(count) };
    if (me.role === "owner") {
      const mine = answers.find((a) => a.home === me.home);
      const by = mine && !mine.by_board && mine.person_id !== me.id ? people.find((p) => p.id === mine.person_id)?.name || "another owner of your home" : "";
      return { ...base, role: "owner" as const, unit: me.unit || "", mine: mine ? { picks: picks(mine) ?? [], comment: by ? "" : mine.comment, by, byBoard: mine.by_board, held: mine.held } : null, result: shared ? result : null };
    }
    const bad = await sql<{ email: string; status: string }[]>`select distinct email, status from fretgone.owner_survey_mail where ref=${s.ref} and status in ('failed', 'unsure')`;
    const [{ waiting }] = await sql<{ waiting: number }[]>`select count(*)::int as waiting from fretgone.owner_survey_mail where ref=${s.ref} and status in ('queued', 'sending')`;
    const starter = people.find((p) => p.starter);
    const sample = homes.flatMap((h) => h.people).find((p) => p.email);
    const under = canHold(s) && wrote(answers) < HOLD;
    let unnamed = 0;
    const row = (h: Home) => {
      const a = notice ? undefined : answers.find((v: Answer) => v.home === h.home);
      // 还没凑够：名字、门牌、归户用的键都不带出服务器。
      if (under && a?.held) return { home: `held-${++unnamed}`, unit: "A home (name held back)", names: "", email: true, picks: picks(a), comment: a.comment, byBoard: false, at: "", held: true };
      return { held: false, home: h.home, unit: h.unit, names: h.people.map((p) => p.name).filter(Boolean).join(", "), email: h.people.some((p) => p.email), picks: picks(a), comment: a?.comment || "", byBoard: Boolean(a?.by_board), at: a ? formatWhen(new Date(a.at), s.tz) : "" };
    };
    return {
      ...base, role: "board" as const, starter: me.starter, director: isDirector(s, me),
      adopt: s.dues && s.stage === "closed" ? await adoptView(sql, s, me, people, count) : null,
      // 没有邮箱的户：一户一张纸条，带它自己的链接，贴门上或当面给。
      slips: (s.dues || byOwner(s) || notice) && s.stage === "open" && !late ? homes.filter((h) => !h.people.some((p) => p.email) && (notice || !answers.some((a) => a.home === h.home))).map((h) => inviteMail(s, h.people[0], starter, homes.length).body) : [], result, waiting, bad: bad.map((r) => r.email),
      // 不署名的排到最后，免得从名单顺序里认出来。
      options: s.options, homes: homes.map(row).sort((a, b) => Number(a.held) - Number(b.held)),
      // 凑够了：发起人可以把各户写的合成一封联名信，信里不带门牌和名字。
      joint: me.starter && canHold(s) && wrote(answers) >= HOLD ? { accounts: answers.filter((a) => a.comment.trim()).map((a) => a.comment.replace(/\s+/g, " ").trim()), to: people.filter((p) => p.role === "board" && !p.starter).map((p) => p.email).join(","), name: me.name ?? "" } : null, directors: people.filter((p) => p.role === "board").length,
      reachable: homes.filter((h) => h.people.some((p) => p.email)).length,
      emails: new Set(people.filter((p) => p.role === "owner" && p.email).map((p) => p.email)).size,
      // 链接换成占位：预览里不能带真业主的链接，董事点进去就能替他答。
      preview: s.stage === "draft" && sample ? inviteMail(s, sample, starter, homes.length).body.replace(/https?:\/\/\S+$/, "[a private link for each owner]") : "",
      contacts: people.filter((p) => p.role === "owner" && (notice || !answers.some((a) => a.person_id === p.id))).map((p) => ({ id: p.id, label: [p.unit, p.name, p.email || "no email"].filter(Boolean).join(", ") })),
      // 转给邻居的链接和查账信的收件人只给发起人：董事不用替他传。
      pass: me.starter && byOwner(s) && !s.dues && !kind.named && !notice && s.stage === "open" && !late ? { url: joinUrl(me.id), text: passOnText(s, me) } : null,
      // 只通知的：不带链接的原文，打印塞门或从自己邮箱发。
      copy: notice && me.starter ? { url: "", text: passOnText(s, me) } : null,
      suggest: me.starter ? (s.asker?.board ?? []).filter((e) => !people.some((p) => p.role === "board" && p.email === e)).join("\n") : "",
      printed: formatWhen(new Date(), s.tz),
    };
  });
}
export type View = NonNullable<Awaited<ReturnType<typeof loadSurvey>>>;
export type BoardView = Extract<View, { role: "board" }>;
export type OwnerView = Extract<View, { role: "owner" }>;

/** 要打印的证人陈述：本人只拿到自己那份，发起的一边拿到全部。只收本人自己在页面上写、勾了亲眼所见的，别人代记的不算。 */
export async function loadStatements(key: string) {
  return withDb(async (sql) => {
    const x = await load(sql, key);
    if (!x) return null;
    const { s, me, people, answers } = x;
    const state = statementOf(s);
    if (!state || s.stage === "cancelled" || s.stage === "draft") return null;
    const day = (d: Date) => new Intl.DateTimeFormat("en-US", { timeZone: s.tz, dateStyle: "long" }).format(new Date(d));
    const list = answers.filter((a) => a.choice === 1 && !a.by_board && a.comment.trim() && (me.role === "board" || a.home === me.home))
      .map((a) => ({ name: people.find((p) => p.id === a.person_id)?.name || "", words: a.comment, written: day(a.at) }));
    return { hoa: s.hoa_name, state, mine: me.role !== "board", list };
  });
}

/** 邻居从转发的链接进来看到的：和邀请信同样的内容，还没有自己的页面。 */
export async function loadJoinPage(key: string) {
  return withDb(async (sql) => {
    const x = await loadJoin(sql, key);
    if (!x) return null;
    const { s, people } = x;
    const homes = homesOf(people).length;
    return { hoa: s.hoa_name, who: whoAsks(s), question: s.question, background: s.background, closes: s.close_text, open: s.stage === "open" && new Date(s.close_at) > new Date(), many: manyOf(s), how: kindOf(s).how,
      choices: [...s.options.map((o) => ({ text: o.text, cost: costText(o, homes) })), { text: NONE, cost: "" }], private: seenBy(s), notYet: notYet(s), pictures: s.options.some((o) => o.pic), files: s.asker?.files?.length ?? 0 };
  });
}
