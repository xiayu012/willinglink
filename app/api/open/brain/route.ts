import { after } from "next/server";
import postgres from "postgres";
import { cleanCaseFile, caseTurn, fileFinalLetter, fileOf, keepInFile, timed, type CaseTurn } from "@/lib/fretgone/brain/case-file";
import { chatRoadOn, chatTurn } from "@/lib/fretgone/brain/chat-road";
import { chatOf, cleanChat, keepFinal, keptOf } from "@/lib/fretgone/brain/chat-state";
import { ANSWERED, ownCameIn, personTurns } from "@/lib/fretgone/brain/own-words";
import { keepAdded, secondOn, secondThought } from "@/lib/fretgone/brain/second-thought";
import { autodraft } from "@/lib/fretgone/brain/autodraft";
import { smsCaseTurn } from "@/lib/fretgone/sms-case";
import { wroteThemselves, newInMail, mailLetter, mailWatch, mailCame, mailRelated, mailThread, fixedReply, heardFrom, recentTalk, takesCaseFile } from "@/lib/fretgone/brain/web-path";
import { holdLetter } from "@/lib/fretgone/brain/letter-gate";
import { letterWatch, ownLetter } from "@/lib/fretgone/brain/own-letter";
import { lettersIn, typedInBoxes, withEdits } from "@/lib/fretgone/brain/letter-boxes";
import { sendAs } from "@/lib/fretgone/brain/things";
import { notePath, theirLines, turnSteps } from "@/lib/fretgone/brain/path-run";
import { noteSurveyTap, startSurvey } from "@/lib/fretgone/owner-survey/actions";
import { askHomes } from "@/lib/fretgone/brain/ask-homes";
import { HANDS, REPLACED } from "@/lib/fretgone/brain/beyond-letter";
import { hands, sendFinal } from "@/lib/fretgone/brain/hands/connect";
import { earlierFacts, lawRead } from "@/lib/fretgone/brain/hands/fill-form";
import { sendNext } from "@/lib/fretgone/brain/hands/send-next";
import { startAssessment } from "@/lib/fretgone/assessment/actions";
import { inviteOn, sendInvited, withoutYesLine } from "@/lib/fretgone/brain/invite";
import { handIn } from "@/lib/fretgone/brain/hand-in";
import { fillAsks } from "@/lib/fretgone/brain/letter-blanks";
import { holdOwnerVote } from "@/lib/fretgone/brain/owner-vote";
import { sameTongue } from "@/lib/fretgone/brain/same-tongue";
import { FIRST_WORDS, happeningNow, urgentHandoff, withFirstWords } from "@/lib/fretgone/brain/urgent";
import { linesInLetter } from "@/lib/fretgone/brain/check-list";
import { talkMatchesLetter } from "@/lib/fretgone/brain/talk-letter";
import { answersWords, lastLetter, claimDue, dueWords, finishDue, keepsLive, newerState, photoWords, queueFiling, remindOn, replyLive, replyWords, resumeFor, saveTrialState, trialState, mailFile, mailFileFor, saveMailFile } from "@/lib/fretgone/brain/due-step";
import { cleanBrainState, talk, stateFromLetters, knownFacts } from "@/lib/fretgone/brain/brain";
import { exitCheck, settler } from "@/lib/fretgone/brain/settle-letter";
import { leversOn } from "@/lib/fretgone/brain/levers/connect";
import { findLevers } from "@/lib/fretgone/brain/levers/find";
import { cluesFor, mailGuess, stateGuess, type Guess } from "@/lib/fretgone/brain/levers/clues";
import { device, recall, remember, lettersBefore } from "@/lib/fretgone/brain/plate";
import { hashIp, signWho } from "@/workers/gmail/who.mjs";
import { buildNote, buildStatuses, signedBuild, startBuild } from "@/lib/fretgone/brain/builds";
import { logOpen } from "@/app/open/log";
import { turnKeeper } from "@/lib/fretgone/brain/web-turn";
import { recordFork, recordStep } from "@/lib/fretgone/funnel";
import { sendGmailMessage } from "@/lib/fretgone/gmail-send";
import { scrub } from "@/workers/gmail/brain.mjs";
import { logIntake } from "@/lib/fretgone/intake";
import { recordPaid } from "@/lib/fretgone/brain/spend";
import { callLog, noted } from "@/lib/fretgone/brain/call-log";
import { readTeam, readVid } from "@/lib/fretgone/visit";
import { isHappening } from "@/workers/gmail/emergency-intake.mjs";
import { talkIn } from "@/workers/gmail/talk-language.mjs";
import { MAX_FILES, readFiles } from "@/workers/gmail/read-files.mjs";

// 唯一的 AI（lib/fretgone/brain）在网页上的入口。逐行 JSON 流回：{t:"text"} 一小段话，最后 {t:"done"} 带按钮、信和会话。
// 会话还在浏览器里。防滥用：同一 IP 每小时 15 轮（2026-12-31 jimmy 同意从 80 降下来：一轮要花约两毛美元）；收信程序带签名递来的信不算，它们全从一个地址来。每日花费上限和其它付费调用共用。
export const dynamic = "force-dynamic";
/** 三十分钟：主 AI 想多久就多久（jimmy 2026-12-28）。 */
export const maxDuration = 1800;

const SLOW = { en: "One moment. I am still working on this, and it will appear here when it is ready.", zh: "稍等，正在生成，写好了就发给您。" };
const hits = new Map<string, number[]>();
const HOUR = 3_600_000;
function allowed(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < HOUR);
  if (recent.length >= 15) return false;
  hits.set(ip, [...recent, now]);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < HOUR)) hits.delete(k);
  return true;
}

async function saveFeedback(f: { message: string; contact?: string; page?: string }) {
  const url = process.env.POSTGRES_URL?.trim();
  if (url) {
    const sql = postgres(url, { max: 1, idle_timeout: 5 });
    try {
      await sql`insert into fretgone.site_feedback (message, contact, page) values (${f.message}, ${f.contact ?? null}, ${f.page ?? null})`;
    } finally {
      await sql.end().catch(() => {});
    }
  }
  // 抄一份到 contact@ 收件箱，jimmy 不用查库也能看到。发信失败不影响用户。
  after(() =>
    sendGmailMessage({
      to: ["contact@fretgone.com"],
      subject: `Site feedback${f.contact ? ` from ${f.contact}` : ""}`,
      text: [f.message, "", `Page: ${f.page ?? "-"}`, `Reply to: ${f.contact ?? "(no email given)"}`].join("\n"),
    }).then(
      () => {},
      (e) => console.warn("Feedback email failed", e instanceof Error ? e.message.slice(0, 120) : "unknown"),
    ),
  );
}

// 网站上的 AI 答不出话（多半是网关余额用完）：写信给 contact@，一小时最多一封。2026-12-21 两次都是碰巧测试才发现的。
async function alertDown() {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return;
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    const sent = await sql`insert into fretgone.funnel_event (flow, step, detail) select 'brain', 'down_alert', '' where not exists (select 1 from fretgone.funnel_event where flow = 'brain' and step = 'down_alert' and created_at > now() - interval '1 hour') returning 1`;
    if (sent.length) await sendGmailMessage({ to: ["contact@fretgone.com"], subject: "The website AI cannot answer", text: "The AI on fretgone.com just failed to answer a visitor. The usual cause is an empty AI Gateway balance. Check and top up here:\nhttps://vercel.com/d?to=%2F%5Bteam%5D%2F%7E%2Fai-gateway\n\nThis alert is sent at most once an hour while it keeps failing." });
  } catch (e) {
    console.warn("brain down alert failed", e instanceof Error ? e.message.slice(0, 120) : "unknown");
  } finally {
    await sql.end().catch(() => {});
  }
}

async function noteNotTriggered(text: string) {
  const url = process.env.POSTGRES_URL?.trim();
  if (!url) return;
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    await sql`insert into fretgone.funnel_event (flow, step, detail) values ('emergency_intake', 'ask_not_triggered', ${text.slice(0, 300)})`;
  } catch (e) {
    console.warn("chat emergency note failed", e instanceof Error ? e.message.slice(0, 120) : "unknown");
  } finally {
    await sql.end().catch(() => {});
  }
}

/** 我们上一句说的。邮件的会话是空的，从来往里看。 */
const lastSaid = (state: Parameters<typeof chatOf>[0]) => { const m = chatOf(state).findLast((x) => x.role === "assistant" && (typeof x.content === "string" || x.content.some((p) => p.type === "text"))); return !m ? "" : typeof m.content === "string" ? m.content : m.content.flatMap((p) => (p.type === "text" ? [p.text] : [])).join("\n"); };

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  let body: { text?: unknown; state?: unknown; channel?: unknown; background?: unknown; outsider?: unknown; mayBuild?: unknown; reply?: unknown; test?: unknown; model?: unknown; autodraft?: unknown; bare?: unknown; natural?: unknown; effort?: unknown; files?: unknown; attached?: unknown; ready?: unknown; due?: unknown; who?: unknown; whoSig?: unknown; caseFile?: unknown; old?: unknown; /** 页面说它接得住回话之后补的那一句。 */ more?: unknown; /** 页面给这一轮起的编号，断了凭它来取（web-turn.ts）。 */ turn?: unknown; /** 团队测试开招的药房或书架，见 levers/connect.ts leversOn。 */ levers?: unknown; /** 收信程序带来的发件人名字。 */ fromName?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  // 收信程序的每一封都带着寄件人的签名（who.mjs），它们另有自己的每人每天上限（email-ai.mjs）。
  const mailed = body.channel === "email" && typeof body.who === "string" && body.who !== "" && typeof body.whoSig === "string" && body.whoSig !== "" && body.whoSig === signWho(body.who);
  if (!mailed && !allowed(ip)) return Response.json({ error: "That is the limit for this hour. Please try again later." }, { status: 429 });
  const text = typeof body.text === "string" ? body.text.trim() : "";
  // 网页传文件本身，在这里读；收信程序自己读好了传文字（它收到的图片常超过一次请求能收的大小）。
  const files = (Array.isArray(body.files) ? body.files : []).slice(0, MAX_FILES + 1) as { name?: string; type?: string; data?: string }[];
  // ready：页面查到开发好了（或没做成），请 AI 主动开口。凭条要有我们的签名，话是这里写的，不收页面传来的话。
  const ready = signedBuild(body.ready) ? body.ready.id : 0;
  // due：“信寄出 14 天了”的那一步（lib/fretgone/brain/due-step.ts）。只认团队测试和这个浏览器自己的待办，话是服务器写的。
  const due = !text && !files.length && readTeam(request.headers) && body.test === true && body.bare === true && Number.isInteger(body.due) ? Number(body.due) : 0;
  if (!text && !files.length && !ready && !due) return Response.json({ error: "Bad request" }, { status: 400 });
  // 收信程序也走这里（workers/gmail/email-ai.mjs）：来信它自己已经进了总收件口，这里不重复记。
  const background = typeof body.background === "string" ? body.background : "";
  const vid = readVid(request.headers);
  // 我们自己的测试（team 标记）不进总收件口。
  const team = readTeam(request.headers);
  // sms 只给我们自己抽查用（scripts/live-sms-check.mjs），只回文字，不发短信；真短信走 sms-ai.ts。
  const channel = body.channel === "email" ? "email" : body.channel === "sms" && team && body.test === true ? "sms" : "web";
  // 测试脚本带 test：照常回答，但不许下开发单（2026-12-21 测速时真下了两张）。只有带 team 标记的才认。
  if (!team && channel === "web" && isHappening(text)) after(() => noteNotTriggered(text));
  if (!team && channel === "web") after(() => logIntake({ channel: "web_chat", text: [text.slice(0, 2000), files.length ? `[attached: ${files.map((f) => String(f?.name ?? "file").slice(0, 60)).join(", ")}]` : ""].filter(Boolean).join("\n"), sender: vid ? `vid:${vid}` : null }));
  // 换模型只认带 team 标记的测试请求和这几个名字，别的值忽略。
  const stronger = (m: unknown) => (team && body.test === true && typeof m === "string" && /^(anthropic\/claude-(sonnet|opus)-5(\.\d)?|openai\/gpt-6(\.\d)?-(sol|terra|luna))$/.test(m) ? m : undefined);
  const encoder = new TextEncoder();
  let down = false;
  let usd = 0;
  // 回话之后补上的那一句（second-thought.ts）。
  let added = "";
  let note: (() => Promise<unknown>) | undefined;
  // 卷宗那一轮失败过几次（flow='brain'）：case_retry 重跑了一步，case_fallback 重跑也没成、直接回答。detail 是哪一步。
  const marks: [string, string][] = [];
  // 页面切走、连接断了也照样答完、记账，答案留给它回来取。
  const kept = turnKeeper(channel === "web" ? body.turn : undefined);
  let settle = () => {};
  const ran = new Promise<void>((resolve) => { settle = resolve; });
  after(async () => {
    await ran;
    await kept.settled();
    if (usd > 0) await recordPaid("brain", usd);
    if (down) await alertDown();
    await note?.();
    for (const [step, detail] of marks) await recordStep("brain", step, null, `${detail}${team ? "|team" : ""}`, vid);
  });
  // 这一回合每次叫模型、叫工具都记一笔，回话发完再存（call-log.ts）。
  const calls = callLog({ test: team });
  after(() => ran.then(() => calls.save()));
  const stream = new ReadableStream({
    start: (controller) => calls.run(async () => {
      let quiet = () => {};
      const send = (x: { t: string; [k: string]: unknown }) => {
        if (x.t === "done" || x.t === "failed") quiet();
        kept.line(x);
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(x)}\n`));
        } catch {}
      };
      // 只给团队抽查：短信走卷宗那条路（开关没开也能试）。只回文字，不发短信、不发邮件、不存库。
      if (channel === "sms" && body.caseFile === true) {
        const turn = await smsCaseTurn(text, cleanCaseFile((body.state as { matter?: unknown } | undefined)?.matter));
        usd = turn.usd;
        down = !turn.words;
        send(turn.words ? { t: "done", text: turn.words, offers: [], drafts: [], state: { messages: [], drafts: [], matter: turn.file }, steps: ["case-file"], usd } : { t: "failed" });
        controller.close();
        return;
      }
      // 到期那一步：认领待办，用服务器上存的那段对话底稿。没有底稿不调模型。
      // 从邮件对话里寄出的信：没有浏览器，认签过名的寄件地址；AI 读的是那份邮件卷宗，下一封由 sendNext 寄给他本人。
      const dueWho = due && typeof body.who === "string" && body.whoSig && body.whoSig === signWho(body.who) ? body.who : "";
      const dueKey = !due ? "" : dueWho ? `email:${dueWho}` : vid && channel === "web" ? `web:${vid}` : "";
      const claimed = dueKey ? await claimDue(dueKey, due) : { case: "", letter: "", reply: "", photos: "", answers: "", thread: "", words: false, days: 14 };
      // 回信那一步：关了开关就放回去、不叫模型。
      const off = Boolean(claimed.reply) && !replyLive();
      const letter = off ? "" : claimed.letter;
      const theirs = letter ? claimed.reply : "";
      if (off) await finishDue(dueKey, due, "");
      // 邮件来话回的是发件表里另一段对话发出的话：接回那段对话（只有团队测试有底稿，别人照旧）。
      const mailFrom = channel === "email" && typeof body.who === "string" && body.outsider !== true && body.whoSig === signWho(body.who.toLowerCase().slice(0, 200)) ? body.who.toLowerCase().slice(0, 200) : "";
      // 新标题的信是新的一件事：不接旧对话、旧卷宗。这条往来自己有卷宗的，也不接别的旧对话。
      const subject = channel === "email" ? text.split("\n\n")[0] : "";
      const related = channel === "email" && mailRelated(subject, body.reply === true);
      const filed = mailFrom && related ? await mailFile(`email:${mailFrom}`, mailThread(subject)) : undefined;
      const found = mailFrom && related && !filed ? await resumeFor(`email:${mailFrom}`) : undefined;
      const resumed = found && cleanBrainState(found.state) ? found : undefined;
      const mailDue = Boolean(dueWho && letter);
      const dueFile = mailDue ? await mailFileFor(dueKey, mailThread(claimed.thread), letter) : undefined;
      const given = mailDue ? { messages: [], drafts: [], ...dueFile } as NonNullable<ReturnType<typeof cleanBrainState>> : cleanBrainState(letter ? await trialState(dueKey, letter) : resumed ? resumed.state : body.state);
      // 他不在的时候对方回过信、信到过期：AI 已经在服务器那份里接着走了，用那一份（due-step.ts ahead）。
      const later = !letter && !resumed && given?.cid && vid && channel === "web" ? cleanBrainState(await newerState(`web:${vid}`, given)) : undefined;
      // 服务器那份更新，也带上他刚在信框里改的字。
      if (later?.chat) later.chat = { ...later.chat, messages: withEdits(later.chat.messages, (body.state as { chat?: { edits?: unknown } } | undefined)?.chat?.edits) };
      const before = later ?? given;
      calls.mark(before?.cid, (before?.turns ?? 0) + 1);
      if (due && !(letter && before)) {
        if (letter) await finishDue(dueKey, due, "");
        send({ t: "failed" });
        controller.close();
        return;
      }
      const read = channel === "web" && files.length ? await readFiles(files, { request: noted(fetch) }).catch(() => null) : null;
      const attached = read?.attached || (channel === "email" && typeof body.attached === "string" ? body.attached : "");
      const statuses = before?.builds?.length ? await buildStatuses(before.builds) : [];
      const done = ready ? statuses.find((x) => x.id === ready && x.status !== "writing") : undefined;
      const words = done ? `[Notice from our system, not typed by the person. ${buildNote(before?.builds ?? [], [done])} Tell them now, in the language they have been using: if it is ready, read it, say what it does for their case and offer it; if it did not work out, say so plainly and what we can still do today.]` : text;
      if (!words && !files.length && !due) {
        send({ t: "failed" });
        controller.close();
        return;
      }
      // 上一句正问着“要不要替您写信请某某”，他单独回了同意：代码发出去，不再问模型（lib/fretgone/brain/invite.ts）。
      const asking = resumed?.origin ?? (channel === "web" && vid ? `web:${vid}` : "");
      const invited = asking && before && !due && !ready && !files.length ? await sendInvited(asking, words, before) : undefined;
      if (invited) {
        await saveTrialState(asking, invited.state, keepsLive(channel, team, channel === "web"));
        send({ t: "done", text: invited.text, offers: [], drafts: invited.state.drafts, state: invited.state, ...(team && body.test === true ? { steps: ["invite:sent"], usd: 0 } : {}) });
        controller.close();
        return;
      }
      // 这个人是谁：邮件带签名的寄件地址；网页用浏览器号。IP 只当线索。
      const who = typeof body.who === "string" ? body.who.toLowerCase().slice(0, 200) : "";
      const key = channel === "email" ? (who && body.whoSig === signWho(who) ? `email:${who}` : "") : channel === "web" && vid ? `web:${vid}` : "";
      // 我们自己的抽查不按网络找记录：同一台电脑上问过的别的案子会混进来。
      const where = channel === "web" && !(team && body.test === true) ? hashIp(ip) : "";
      const on = channel === "web" ? device(request.headers.get("user-agent")) : "";
      // 和开发好了的通知一样：不是他说的话，不找记录、不记进他的记录。
      const notice = Boolean(done) || Boolean(letter) || (channel === "email" && text.includes("\nThis is an automatic notice, not typed by the person: they have added photos"));
      const said = letter ? (theirs ? replyWords(letter, theirs) : claimed.answers ? answersWords(lastLetter(before?.messages ?? []) || letter, claimed.answers) : claimed.photos ? photoWords(letter, claimed.photos) : dueWords(letter, claimed.days)) : words;
      // 这件事的记录：网页的在会话里，邮件的按往来存着。
      const ownMail = channel === "email" && body.outsider !== true;
      const earlier = before ?? (ownMail && related ? stateFromLetters(await lettersBefore(key)) : undefined);
      const start = filed ? { ...(earlier ?? { messages: [], drafts: [] }), ...filed } : earlier;
      if (filed) calls.mark(filed.cid, (filed.turns ?? 0) + 1);
      // 邮件往来也带着对话编号：这一件自己的那几轮不再当成“以前聊过的”又递一遍。
      const known = notice || resumed ? "" : await recall(key, where, channel, !start?.cid && !before, on, start?.cid);
      const bare = channel === "web";
      const inviting: string[] = [];
      let guessed: Guess | undefined;
      const options: Parameters<typeof talk>[2] = { ...(asking && !notice && body.outsider !== true ? { invite: inviteOn(asking, inviting) } : {}), ...(team && body.test === true && (body.effort === "medium" || body.effort === "high") ? { effort: body.effort } : {}), status: notice ? "" : [buildNote(before?.builds ?? [], statuses), known].filter(Boolean).join("\n\n"), startBuild: channel === "web" && !theirs && !mailDue ? startBuild : undefined, channel: mailDue ? "email" : channel, background: resumed ? "" : background, attached, notice: Boolean(letter), /* 带着别人写的话进来的（对方回信、大家写的回答）：这一轮只给查资料的工具。 */ inbound: Boolean(theirs) || claimed.words, testModel: stronger(body.model), outsider: channel === "email" && body.outsider === true, mayBuild: !theirs && !mailDue && !(team && body.test === true) && (channel === "web" || body.mayBuild === true), onText: holdLetter((piece) => send({ t: "text", piece })), onStep: (tool) => send({ t: "doing", tool }), ...(key && !notice && body.outsider !== true ? { remind: remindOn(key), hands: hands({ key, ip, team, court: fileOf(start)?.court, facts: earlierFacts(chatOf(start)), read: lawRead(chatOf(start)), guess: () => guessed?.state, typed: typedInBoxes(start?.chat?.messages).join("\n") }), holdVote: (ask: Record<string, unknown>, said: string) => holdOwnerVote(ask, key.startsWith("email:") ? `${said}\n${who}` : said, (b) => startAssessment(b, ip, team, key)), askEvery: (ask: Record<string, unknown>, said: string) => askHomes(ask, key.startsWith("email:") ? `${said}\n${who}` : said, async (b) => { const ref = await startSurvey(b, ip, team); if (vid) await noteSurveyTap(ref, vid); return ref; }) } : {}), saveFeedback: theirs ? undefined : async (f) => { if (!team) await saveFeedback(f); } };
      const began = Date.now();
      const mail = channel === "email" && body.outsider !== true;
      // 邮件只看这次新写的话。
      const fresh = mail ? newInMail(said) : said;
      const tongue = talkIn([...personTurns(start?.messages ?? []).map((m) => wroteThemselves(String(m.content ?? ""))), ...ownCameIn(fileOf(start)), ...(notice || theirs ? [] : [fresh])]);
      // 整句只是道谢、打招呼（英文、中文）：固定回一句，不调模型。
      const fixed = channel !== "sms" && body.outsider !== true && !notice && !options.attached && !files.length ? fixedReply(fresh, channel === "web", { last: lastSaid(start), lang: tongue }) : undefined;
      if (fixed) {
        const state = { ...(start ?? { drafts: [] }), messages: [...(start?.messages ?? []), { role: "user" as const, content: said }, { role: "assistant" as const, content: fixed }] };
        if (vid && channel === "web" && (keepsLive(channel, team, bare) || (team && body.test === true && body.bare === true))) await saveTrialState(`web:${vid}`, state, keepsLive(channel, team, bare));
        send({ t: "done", text: fixed, offers: [], drafts: state.drafts, state, ...(team && body.test === true ? { steps: ["fixed"], usd: 0 } : {}) });
        controller.close();
        return;
      }
      // 只给团队测试：天然的 AI 加轮子（brain.ts NATURAL_TOOLS）。不替他补问话、不催信、不摆功能和走法。
      const natural = bare && team && body.test === true && (body.natural === true || body.natural === "features") ? body.natural : false;
      // 一条路：网页和邮件都走卷宗（case-file.ts），长短都走。哪几种不走见 web-path.ts takesCaseFile。哪一步没成重跑一次，再不成用短说明直接回答。
      const filedAlready = Boolean(fileOf(start));
      const road = (bare || mail) && !natural && takesCaseFile({ fresh, done: Boolean(done) });
      // 网页和邮件都走聊天那条路（chat-road.ts）：整段来往每回都带给它。FRETGONE_CHAT_ROAD=0 都退回卷宗那条老路，只留这一条退路。
      const chatting = road && chatRoadOn();
      // 没有卷宗的旧对话转过来：带上最近几句，和邮件往来一起只给这一轮看。
      const about = [background, !filedAlready && start && !chatting ? recentTalk(start.messages) : ""].filter(Boolean).join("\n\n");
      const came = theirs ? `${ANSWERED}\n${theirs.slice(0, 4000)}` : [mail ? mailCame(said, filedAlready) : said, options.attached].filter(Boolean).join("\n\n");
      // 每一步花多久（毫秒）：团队测试回给页面，也打进服务器日志。
      const ms: Record<string, number> = {};
      // 认“他说过没有”的证据：他这次写的全文和传的文件。别人的回信、系统通知不算他的。
      const evidence = notice || theirs ? [] : [mail ? wroteThemselves(said) : said, options.attached ?? ""].filter(Boolean);
      let firstText = false;
      // 他家此刻是不是在出事：和回答同时问，不挡回答。刚出事的，这一句问清了代码马上说头一句，不等 AI。
      const wasUrgent = Boolean(start?.urgent), speaks = channel === "web" && !notice && !theirs;
      const now = speaks ? happeningNow(fresh, wasUrgent) : Promise.resolve({ on: wasUrgent, hotline: wasUrgent, usd: 0 });
      // 两分钟还没好就先说一声；每十五秒送一行空的，免得手机把一直没动静的线掐了。
      if (channel === "web" && !notice) {
        const slow = setTimeout(() => send({ t: "wait", text: SLOW[tongue === "zh" ? "zh" : "en"] }), 120_000), beat = setInterval(() => send({ t: "beat" }), 15_000);
        quiet = () => { clearTimeout(slow); clearInterval(beat); };
      }
      const firstWords = FIRST_WORDS[tongue === "zh" ? "zh" : "en"];
      const hear = options.onText && ((piece: string) => { if (!firstText) { firstText = true; ms.firstText = Date.now() - began; } options.onText?.(piece); });
      if (speaks && !wasUrgent) void now.then((x) => { if (x.on && !firstText) hear?.(`${firstWords}\n\n`); });
      // 招的药房（levers/connect.ts）：只有团队测试带 levers 才有，访客没有。
      const mode = road && !chatting ? leversOn(team, body) : undefined;
      const levers = mode ? { ...(mode.find ? { find: findLevers } : {}), clues: await cluesFor({ channel, headers: request.headers, key, fromName: typeof body.fromName === "string" ? body.fromName : undefined, text: mail ? said : undefined, hoaName: knownFacts(start?.drafts ?? []).hoaName, said: [...(start?.messages ?? []).filter((m) => m.role === "user").map((m) => String(m.content ?? "")), knownFacts(start?.drafts ?? []).state, said].join("\n") }).catch(() => []) } : undefined;
      // 访客在网页上没说在哪个州：按上网位置猜一个，去查那个州的法。
      // 邮件看不出他在哪上网（信从邮箱公司的服务器来），只认他自己签名里的州。
      const told = [...(start?.messages ?? []).filter((m) => m.role === "user").map((m) => String(m.content ?? "")), knownFacts(start?.drafts ?? []).state, came].join("\n"), mayGuess = road && !levers && !notice && !theirs;
      const seenAt = mayGuess && channel === "web" ? stateGuess(request.headers, told) : "";
      const guess: Guess | undefined = seenAt ? { state: seenAt, by: "connection" } : mayGuess && mail ? mailGuess(fresh, told) : undefined;
      guessed = guess;
      const turned: CaseTurn = road ? await timed(ms, "case", (chatting ? chatTurn : caseTurn)(talk, start, said, came, { ...options, ...(chatting ? {} : { settle: settler(start, said, undefined, undefined, evidence[1] ?? "") }), onText: hear, ...(levers ? { levers } : {}), ...(guess ? { guess } : {}), ...(chatting && speaks ? { happening: now.then((x) => x.hotline) } : {}) }, undefined, about)) : { usd: 0 };
      for (const step of turned.retried ?? []) marks.push(["case_retry", step]);
      if (turned.failed) marks.push(["case_fallback", turned.failed]);
      // 话已经在屏幕上了，后面还在核对信：让页面接着显示“在写信”。
      if (turned.reply && !turned.final && ownLetter(turned.reply.text)) options.onStep?.("check_letter");
      let reply: Awaited<ReturnType<typeof talk>> = turned.reply ?? await talk(start, said, { ...options, ...(natural ? { natural } : {}), letterTool: (bare || mail) && !notice }).catch(() => null);
      if (reply && !turned.reply && turned.usd) reply = { ...reply, usd: reply.usd + turned.usd };
      // 发给大家的那一份已经起好、正等他点头：这句不能跟着丢。
      if (reply && turned.line) {
        const last = reply.state.messages.at(-1);
        reply = { ...reply, text: `${reply.text}\n\n${turned.line}` };
        if (last?.role === "assistant") reply.state.messages[reply.state.messages.length - 1] = { ...last, content: `${String(last.content ?? "")}\n\n${turned.line}` };
      }
      let blanks = 0, unchecked = false, check: string[] = [], removed: string[] = [];
      // 聊天那条路答的就是定稿（chat-road.ts），不过这些步骤，后面不动它的字。
      if (reply && !turned.final && (bare || mail)) {
        const from = start?.messages.length ?? 0;
        // 信没用工具单独交、还写在话里的：把头尾标死，后面每一步照它认（hand-in.ts）。
        if (!notice) reply = await handIn(reply, from).catch(() => reply) ?? reply;
        // 出口把关（只认他自己说过的事实）；开口前核过、没再变的信不问第二遍（settle-letter.ts）。
        ({ reply, blanks, unchecked, check, removed } = await timed(ms, "gate", exitCheck(reply, from, turned.reply ? turned.settled : undefined, undefined, undefined, evidence)));
        // 回话里讲信的话和信对齐（lib/fretgone/brain/talk-letter.ts）。
        reply = talkMatchesLetter(reply, from);
        // 到期、回信那几步的话直接寄到他邮箱：信里要对方答复的日子先填好。
        const text = letter ? fillAsks(reply.text) : reply.text, last = reply.state.messages.at(-1);
        if (text !== reply.text) {
          if (last?.role === "assistant") reply.state.messages[reply.state.messages.length - 1] = { ...last, content: fillAsks(String(last.content ?? "")) };
          reply = { ...reply, text };
        }
      }
      if (reply && turned.kept) reply = keepInFile(reply, turned.kept);
      // 聊天那条路没成、直接回答的：他的话照样进来往，回话下一轮从会话里接上。
      if (reply && turned.keptChat) reply = { ...reply, steps: [...reply.steps, "case-file:kept"], state: { ...reply.state, matter: undefined, chat: cleanChat(turned.keptChat) } };
      if (reply) reply = fileFinalLetter(reply);
      // 这段对话的编号在存底稿、起草之前定好：到期那一步、换渠道回话、改过的信都接着记在同一件事上。
      if (reply) reply.state.cid ??= crypto.randomUUID().replace(/-/g, "").slice(0, 12);
      // 我们代寄过信的案子走到这一步：话和下一封信由代码寄给他本人，回一个 YES 就寄出，地址只取存下的那封（hands/send-next.ts）。
      let nextMailed = false;
      if (reply && letter && claimed.case) ({ reply, mailed: nextMailed } = await sendNext(reply, { caseRef: claimed.case, team, unchecked, check }));
      // 信改定了：他要寄的，发确认信给他；没说的，问一次要不要替他寄（hands/connect.ts）。
      if (reply && key) reply = await sendFinal(reply, { key, ip, team, said: [...(road ? [heardFrom(start, came, mail)] : theirLines(reply.state.messages)), ...typedInBoxes(reply.state.chat?.messages)].join("\n"), notice, signing: reply.steps.includes("ask_homes:draft"), check, removed, unchecked });
      const happening = await now;
      if (reply && speaks && happening.on && !wasUrgent) reply = withFirstWords(reply, firstWords);
      // 代码添的那几句，跟 AI 说的是同一种话、同一个称呼。
      if (reply && turned.spoken) reply = await timed(ms, "tongue", sameTongue(reply, turned.spoken, turned.asIs));
      // 只给团队测试：回话定稿后代码把第一样的信起好（lib/fretgone/brain/autodraft.ts）。出错不影响回话。
      if (reply && team && body.test === true && body.autodraft === true) await autodraft(reply, channel).catch((e) => console.warn("autodraft failed", e instanceof Error ? e.message.slice(0, 200) : "unknown"));
      // 几只手已经能办的旧页面，卷宗这条路上不再递。
      if (reply?.steps.includes("case-file") && reply.offers?.some((o) => REPLACED.includes(o.id))) reply = { ...reply, offers: reply.offers.filter((o) => !REPLACED.includes(o.id)) };
      // 它要请人进来：发给谁、说什么、对方会看到什么，由代码原样写在回话最后，等他点头。
      if (reply && inviting.length) {
        const tail = inviting.join("\n\n"), last = reply.state.messages.at(-1);
        // 它自己也常写一句“回 YES 就发”，和下面代码写的重复。
        const said = withoutYesLine(reply.text);
        reply = { ...reply, text: `${said}\n\n${tail}`, steps: [...reply.steps, `invite:${inviting.length}`] };
        if (last?.role === "assistant") reply.state.messages[reply.state.messages.length - 1] = { ...last, content: `${withoutYesLine(String(last.content ?? ""))}\n\n${tail}` };
      }
      // 正在漏水这类处境：代码把催维修放进车里（lib/fretgone/brain/urgent.ts）。
      if (reply && channel === "web" && !notice) reply = urgentHandoff(reply, happening.on);
      // 回话和信都改定了，才记进来往：下一回它看到的就是他看到的。
      if (reply) reply = keepFinal(reply);
      // 每封信一个框；发信按钮要不要直接抄送带案号，看写信时填的收信人和称呼行（own-letter.ts letterWatch）。
      const theirs0 = reply ? theirLines(reply.state.messages).join("\n") : "", mailTalk = reply && mail ? mailLetter(reply.text).talk : undefined;
      const owns = reply && (mail || bare) ? lettersIn(reply).map((x) => ({ ...x, ...(sendAs(x) ? { sendAs: sendAs(x) } : {}), at: mail ? undefined : x.at, blanks, ...(check.length ? { check: linesInLetter(check, x.body) } : {}), ...(unchecked ? { unchecked } : {}), watch: mail ? mailWatch(x.body, mailTalk ?? "", undefined, theirs0, x.to) : letterWatch(x.body, undefined, theirs0, x.to) })) : [];
      usd = (reply?.usd ?? 0) + (read?.usd ?? 0) + happening.usd;
      down = !reply;
      // 第几回合、累计花多少，存记录之前就加上：邮件下一封、到期那一步接着数。
      if (reply) {
        reply.state.turns = (reply.state.turns ?? 0) + 1;
        reply.state.cost = Math.round(((reply.state.cost ?? 0) + usd) * 1e6) / 1e6;
      }
      const dueCase = letter ? await finishDue(dueKey, due, reply?.text ?? "", nextMailed) : undefined;
      // 团队测试的网页对话在服务器上留一份底稿，到期那一步要用。
      if (reply && vid && channel === "web" && team && body.test === true && body.bare === true) await saveTrialState(`web:${vid}`, reply.state);
      // 真用户的网页对话也留底稿（FRETGONE_DUE_LIVE=0 关）。
      if (reply && vid && keepsLive(channel, team, bare)) await saveTrialState(`web:${vid}`, reply.state, true);
      // 他说向州里递了投诉：替他盯着日子。
      // 它自己记了提醒的，不再按字面猜一遍。
      const watchKey = bare && vid ? `web:${vid}` : mail ? key : "";
      if (reply && watchKey && !notice && !reply.steps.some((x) => x.startsWith("reminder:"))) await queueFiling(watchKey, mail ? fresh : words, theirLines(reply.state.messages).join("\n"));
      // 邮件这一轮的记录，按寄件人加标题存下；我们起的信另有标题的，对方照那个标题回来也认得。接着网页对话的那种记回原对话（下面）。
      if (reply && ownMail && key && !resumed && (reply.state.chat || reply.state.matter) && reply.steps.some((x) => x.startsWith("case-file"))) {
        for (const thread of new Set([mailThread(subject), ...owns.map((x) => mailThread(x.subject))])) await saveMailFile(key, thread, keptOf(reply.state));
      }
      // 邮件代寄的信走完这一步，记录照样存回去：原来的标题、下一封的标题都认得。
      if (reply && mailDue && (reply.state.chat || reply.state.matter)) {
        for (const thread of new Set([mailThread(claimed.thread), ...owns.map((x) => mailThread(x.subject))])) await saveMailFile(dueKey, thread, keptOf(reply.state));
      }
      // 换渠道的这一轮也记回原对话，下一封接着它。
      if (reply && resumed) await saveTrialState(resumed.origin, reply.state);
      // 团队测试把这一轮发生的事记一笔（workers/gmail/path-run.mjs）。换渠道回来的记在原对话那一行。
      const path = resumed ? resumed.origin : vid && channel === "web" && team && body.test === true && body.bare === true ? `web:${vid}` : "";
      if (reply && path) {
        const happened = turnSteps({ channel, said: !notice, ...(letter ? { due: { case: dueCase ?? "", reply: Boolean(theirs) } } : {}), text: reply.text, steps: reply.steps, tools: reply.timing?.tools });
        // 只有团队测试本人的一轮开新行；到期那一步和换渠道回话只往已有的行追加（它们也可能是真用户的）。
        const target = { conversation: path, cid: reply.state.cid, open: !letter && !resumed, ...(dueCase ? { ref: dueCase } : {}) };
        const messages = reply.state.messages;
        after(() => notePath(target, happened, messages));
      }
      if (reply) {
        // 一段对话累计花多少、推荐了什么（和旧导购记在同一处，前后能比）。
        const s = reply.state;
        const cid = s.cid!;
        calls.mark(cid, s.turns ?? 1);
        note = async () => {
          const { turns, cost = 0 } = s;
          await recordStep("ask_search", "cost", cid, `${cost.toFixed(5)}|${turns}`);
          // 表里填了 missing 的地方记成开发清单。开表的只有我们自己的测试，所以这里不按 team 跳过。
          for (const x of reply.steps) if (x.startsWith("missing:")) { const [where, what] = x.slice(8).split("|"); await recordStep("form", "missing", cid, `${where}|${scrub(what ?? "").slice(0, 200)}`); }
          // 我们自己的抽查不记。
          // 车走的哪条路、放了什么、点了哪一样开始（flow='cart'，同一段对话用 cid 串；点开写好的信记在 ask_search/chat_letter，用浏览器号对上）。
          // 看数：select step, count(*) from fretgone.funnel_event where flow = 'cart' group by 1;
          for (const x of team ? [] : reply.steps) {
            const [kind, id] = x.split(":");
            if (kind === "route") await recordStep("cart", id, cid, (reply.offers ?? []).map((o) => o.id).join("+"), vid);
            if (kind === "cartstart") await recordStep("cart", "start", cid, id, vid);
          }
          for (const x of team ? [] : reply.steps) {
            const [kind, fork] = x.split(":");
            if (kind === "fork" || kind === "forkstart") await recordFork(kind === "fork" ? "cart" : "start", cid, fork, vid);
          }
          if (!notice) await remember(key, where, channel, text || words, [reply.text, added].filter(Boolean).join("\n\n"), on, { letters: reply.drafts.filter((d) => reply.steps.includes(`draft_letter:${d.id}`)), team, cid });
        };
        // 说过的就记下，页面不再催第二遍。
        for (const b of s.builds ?? []) if (statuses.some((x) => x.id === b.id && x.status !== "writing" && (!ready || x.id === ready))) b.told = true;
        logOpen("suggest", request.headers.get("user-agent"), null, [reply.offer, ...reply.drafts.map((d) => d.id)].filter(Boolean).join(","));
      }
      if (reply) {
        ms.total = Date.now() - began;
        if (reply.timing) reply.timing.ms = { ...reply.timing.ms, ...ms };
        console.log("turn ms", JSON.stringify(reply.timing?.ms ?? ms));
      }
      send(reply ? { t: "done", text: owns.length && mailTalk !== undefined ? mailTalk : reply.text, offer: reply.offer, ...(channel === "web" && turned.basis ? { basis: turned.basis } : {}), offers: reply.offers, whole: reply.whole, used: reply.used, drafts: channel === "email" ? reply.drafts.filter((d) => reply.steps.includes(`draft_letter:${d.id}`)) : reply.drafts, state: reply.state, ...(reply.forms?.length ? { forms: reply.forms } : {}), build: channel === "email" ? reply.build : undefined, timing: team ? reply.timing : undefined, ...(team && body.test === true ? { steps: reply.steps, usd: reply.usd } : {}), /* own 是最后一封：还开着旧页面的、还没重启的收信程序只认它。 */ ...(owns.length ? { own: owns.at(-1), owns } : {}) } : { t: "failed" });
      // 回话已经在他眼前了，再看一眼，有要紧的才补一句。只跟着他自己开口的轮次，别人来信引起的不走。
      if (reply && body.more === true && secondOn() && channel === "web" && !theirs && !letter && !claimed.words && !resumed && !turned.final && reply.steps.includes("case-file")) {
        const can = Object.values(options.hands ?? {}).map((h) => h.tool.function.description);
        if (options.askEvery) can.push(HANDS[0].what);
        if (options.remind) can.push("Set a reminder and write to them on that day.");
        const look = await secondThought(reply, can).catch(() => ({ more: "", raw: "", usd: 0 }));
        usd += look.usd;
        reply.state.cost = Math.round(((reply.state.cost ?? 0) + look.usd) * 1e6) / 1e6;
        added = look.more;
        console.log("second thought", added ? "added" : "nothing", look.usd);
        if (added) {
          keepAdded(reply.state, added);
          if (vid && (keepsLive(channel, team, bare) || (team && body.test === true && body.bare === true))) await saveTrialState(`web:${vid}`, reply.state, keepsLive(channel, team, bare));
        }
        if (added || (team && body.test === true)) send({ t: "more", text: added, state: reply.state, ...(team && body.test === true ? { usd: look.usd, raw: look.raw } : {}) });
      }
      try {
        controller.close();
      } catch {}
    }).catch((e) => {
      kept.fail();
      throw e;
    }).finally(settle),
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } });
}
