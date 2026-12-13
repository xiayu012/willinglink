import { logIntake } from "@/lib/fretgone/intake";
import { replyToMessage } from "@/workers/gmail/brain.mjs";
import { after } from "next/server";
import type { Member } from "@/lib/fretgone/board-meeting/rules";
import { checkStep, db, outcome, parseSpokenVote, say, spokenName, stepUrl, twiml, verifyTwilio } from "@/lib/fretgone/board-meeting/voice";

// TwiML 是 XML，地址里的 & 必须转义，否则 Twilio 解析失败（错误 12100）。
const xu = (...a: Parameters<typeof stepUrl>) => stepUrl(...a).replace(/&/g, "&amp;");

export const runtime = "nodejs";

const cols = "email, name, willing_signer, willing_secretary, vote, manager_choice, voted_at, signed_name, signed_at";

// 电话主持流程：open（开场、点名、请人提议附议）→ vote/heard（逐个口头表决并复述）→ done（宣布结果）。
export async function POST(request: Request) {
  const params = Object.fromEntries((await request.formData()).entries()) as Record<string, string>;
  const u = new URL(request.url);
  if (!verifyTwilio(request, params) || !checkStep(u)) return new Response("forbidden", { status: 403 });
  const id = u.searchParams.get("id")!, s = u.searchParams.get("s")!;
  const i = Number(u.searchParams.get("i")), r = Number(u.searchParams.get("r"));
  const sql = db();
  try {
    const members = [...(await sql.unsafe<Member[]>(`select ${cols} from fretgone.board_meeting_member where meeting_id=$1 order by email`, [id]))];
    const signers = members.filter((m) => m.willing_signer && m.name).map((m) => m.name).join(" and ");
    if (s === "open") {
      return twiml(
        say("Hello. I am FretGone's A.I. meeting host, an automated assistant. I am joining by phone to help run the vote. Nothing is recorded.") +
        say(`This board meeting is about who can sign on the association's bank accounts. There are ${members.length} directors: ${members.map(spokenName).join(", ")}.`) +
        say(signers ? `The proposed signers are ${signers}.` : "Please agree out loud on who will be the signers.") +
        say("Could one director please say: I move that the directors who volunteered become authorized signers. And another director: I second. I will wait about twenty seconds.") +
        `<Pause length="20"/>` + say("Thank you. Now I will call each director by name. Please answer yes or no.") +
        `<Redirect method="POST">${xu(id, "vote", 0)}</Redirect>`,
      );
    }
    if (s === "vote") {
      if (i >= members.length) return twiml(`<Redirect method="POST">${xu(id, "done")}</Redirect>`);
      const m = members[i];
      if (m.vote) return twiml(say(`${spokenName(m, i)} already voted ${m.vote} by email.`) + `<Redirect method="POST">${xu(id, "vote", i + 1)}</Redirect>`);
      return twiml(
        `<Gather input="speech" language="en-US" hints="yes, no, aye, nay" speechTimeout="auto" timeout="8" method="POST" action="${xu(id, "heard", i, r)}">` +
        say(`${spokenName(m, i)}, how do you vote? Yes or no?`) + `</Gather>` +
        `<Redirect method="POST">${xu(id, "heard", i, r)}</Redirect>`,
      );
    }
    if (s === "heard") {
      const m = members[i];
      const v = parseSpokenVote(params.SpeechResult || "");
      after(() => logIntake({ channel: "voice", sender: params.To || null, text: params.SpeechResult || "" }));
      console.log(`voice heard: i=${i} r=${r} conf=${params.Confidence ?? ""} text="${(params.SpeechResult || "").slice(0, 80)}" -> ${v ?? "unclear"}`);
      if (m && v) {
        await sql`update fretgone.board_meeting_member set vote=${v}, manager_choice=coalesce(manager_choice, 'keep'), voted_at=now() where meeting_id=${id} and email=${m.email} and vote is null`;
        await sql`insert into fretgone.funnel_event (flow, step, ref, detail) values ('board_meeting', 'vote_voice', ${id}, ${v})`.catch(() => {});
        return twiml(say(`Thank you. I recorded ${v} from ${spokenName(m, i)}.`) + `<Redirect method="POST">${xu(id, "vote", i + 1)}</Redirect>`);
      }
      // 董事问了问题：AI 答一句，再请他投票（最多两次）。
      const words = params.SpeechResult || "";
      if (m && r < 2 && /\?|\b(what|why|who|how|which|when|explain|mean)\b/i.test(words)) {
        const answer = await replyToMessage({ sql, channel: "phone", message: words, fast: true, context: `A director asked this during a board vote by phone. The resolution: the directors who volunteered become authorized signers on the association's bank accounts. Proposed signers: ${signers || "not agreed yet"}. One or two short spoken sentences.` });
        if (answer) return twiml(say(answer) + `<Redirect method="POST">${xu(id, "vote", i, r + 1)}</Redirect>`);
      }
      if (m && r < 1) return twiml(say("Sorry, I did not catch that.") + `<Redirect method="POST">${xu(id, "vote", i, 1)}</Redirect>`);
      return twiml(say(`I will mark ${m ? spokenName(m, i) : "this director"} as not voted for now. You can still vote by replying YES or NO to the meeting email.`) +
        `<Redirect method="POST">${xu(id, "vote", i + 1)}</Redirect>`);
    }
    // done
    const o = outcome(members);
    return twiml(
      say(`The vote is ${o.yes} for, ${o.no} against, and ${o.absent} not voted.`) +
      say(o.passed ? "The resolution is approved. Everyone will get an email with the result, and the secretary will get an email to certify it. Then the bank papers arrive as a PDF." : "The resolution is not approved yet. It needs a majority of all directors. Directors who did not vote can still reply YES or NO to the meeting email for the next three hours.") +
      say("That is all from me. Thank you, and goodbye.") + "<Hangup/>",
    );
  } finally {
    await sql.end();
  }
}
