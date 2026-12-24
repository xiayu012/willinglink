"use client";

import { useEffect, useMemo, useState } from "react";
import { usePrefill } from "./use-prefill";
import { DraftLinks } from "./webmail-links";
import { MEETING_STATES, RECALL_GUIDE_FL, REMOVAL_FACTS, budgetTool, developerTool, floridaRecallInvite, hasSeparateCondoMeetingRule, meetingRule, petitionDraft, petitionNeedLine, ruleFor } from "@/workers/gmail/special-meeting-states.mjs";
import { electionMethod, electionRule, quorumLine, splitElectionRule } from "@/workers/gmail/proxy-rules.mjs";
import { FIELD_LABELS } from "@/workers/gmail/owner-powers.mjs";
import styles from "./home.module.css";

// 首页浮层：业主联名请愿召开特别会议（2026-12-10，从 Reddit 案例提炼）。
// 选州 → 显示要多少业主联名 → 给 FretGone 的草稿（[FG-SM-…]），收信程序回一段可以转给邻居的签名邀请。
type Kind = "hoa" | "condo";
type Mode = "meeting" | "letter" | "remove" | "election" | "vote";
const REMOVE_ITEM = "- Remove director(s): ";
type Facts = { cite: string; scope?: string; tip?: string; mechanism: Record<keyof typeof FIELD_LABELS, string> };
// 2026-12-10 重读案例后加"联名信"：投票前要求暂缓、公开合同、反对预算，不一定要开会。

const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "special_meeting", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

// 2026-12-23：董事会选举凑票（election-votes.mjs）。同一套邻居链接和按户计数，目标是开会最低人数。标签要和 parseElectionBody 认的一致。
const electionTemplate = (seed: Record<string, string>) =>
  [
    "Hello FretGone,",
    "",
    `Community name: ${seed.hoaName ?? ""}`,
    `Number of homes (units or lots): ${seed.homes ?? ""}`,
    "Candidates (one per line):",
    ...(seed.candidates ? seed.candidates.split(/\s*;\s*/).filter(Boolean).map((c) => `- ${c}`) : ["- "]),
    "",
    `Meeting date (if set): ${seed.meetingDate ?? ""}`,
    `Meeting time and place: ${seed.meetingPlace ?? ""}`,
    "Last day to sign up as a candidate (if you know): ",
    "Who will carry signed proxies to the meeting: ",
    `Percentage your bylaws require for a meeting to count (if you know): ${seed.quorum ?? ""}`,
    "",
    `Your name: ${seed.name ?? ""}`,
    `Your home (address or unit): ${seed.home ?? ""}`,
  ].join("\n");

// 对一项提案投票（涨会费、改章程）：按日期倒排，收委托票和撤销书（proposal-vote.mjs）。标签要和 parseElectionBody 认的一致。
const voteTemplate = (seed: Record<string, string>) =>
  [
    "Hello FretGone,",
    "",
    `Community name: ${seed.hoaName ?? ""}`,
    `Number of homes (units or lots): ${seed.homes ?? ""}`,
    "Proposal being voted on (one line): ",
    "",
    `Meeting date (if set): ${seed.meetingDate ?? ""}`,
    `Meeting time and place: ${seed.meetingPlace ?? ""}`,
    "Who will carry signed proxies to the meeting: ",
    "",
    `Your name: ${seed.name ?? ""}`,
    `Your home (address or unit): ${seed.home ?? ""}`,
  ].join("\n");

export function SpecialMeetingPreview() {
  const [state, setState] = useState("");
  const [kind, setKind] = useState<Kind>("hoa");
  const [mode, setMode] = useState<Mode>("meeting");
  const [seed, setSeed] = useState<Record<string, string>>({});
  // 搜索框导购问清的内容自动填进来（见 use-prefill.ts）。
  usePrefill("special-meeting", (v, all) => {
    if (v.state) setState(v.state);
    if (all.kind === "hoa" || all.kind === "condo") setKind(all.kind);
    if (all.mode === "meeting" || all.mode === "letter" || all.mode === "remove" || all.mode === "election" || all.mode === "vote") setMode(all.mode);
    setSeed(v);
  });
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  const election = mode === "election";
  const voting = mode === "vote";
  const split = state ? (election || voting ? splitElectionRule(state) || (voting && state === "New York") : hasSeparateCondoMeetingRule(state)) : false;
  const removing = mode === "remove";
  const rule = state ? (removing ? ruleFor(state, split ? kind : "hoa", [`${REMOVE_ITEM}x`]) : meetingRule(state, split ? kind : "hoa")) : null;
  const facts: Facts | null = removing && !(split && kind === "condo") ? ((REMOVAL_FACTS as unknown as Record<string, Facts>)[state] ?? null) : null;
  // 佛州的书面罢免要用州里的表：不走邮件联名，只给邻居邀请。
  const floridaRecall = removing && state === "Florida" && Boolean(facts);
  const [draft, setDraft] = useState(petitionDraft("meeting", { bylaws: true }));
  const needsBylaws = !rule?.pct;
  // 只有模板的字真变了才重铺：换州、重复收到同样的预填，都不冲掉用户在框里改过的字。
  const base = floridaRecall ? floridaRecallInvite() : election ? electionTemplate(seed) : voting ? voteTemplate(seed) : petitionDraft(mode, { bylaws: needsBylaws, state, seed });
  useEffect(() => setDraft(base), [base]);
  const vote = { state, kind: split ? kind : ("hoa" as Kind) };
  const byBallot = election && state ? electionMethod(vote).by === "ballot" : false;
  const voteRule = election && state ? electionRule(vote.state, vote.kind) : null;
  const subject = useMemo(
    () => (state ? `${election ? "Board election votes" : voting ? "Owner vote" : mode === "letter" ? "Joint letter to the board" : "Special meeting petition"} — ${state} ${split && kind === "condo" ? "condo" : "HOA"} [FG-SM-${reference}]` : ""),
    [state, split, kind, reference, mode],
  );

  useEffect(() => {
    if (state) send("state_chosen", reference, `${state} ${split ? kind : "hoa"}`);
  }, [state, kind, split, reference]);

  return (
    <div className={styles.idrFields}>
      <div className={styles.recordsNote}>
        <label>
          <span className="sr-only">Select your property state</span>
          <select value={state} onChange={(event) => setState(event.target.value)}>
            <option value="" disabled>
              Select your state
            </option>
            {MEETING_STATES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">What do you need</span>
          <select value={mode} onChange={(event) => setMode(event.target.value as Mode)}>
            <option value="remove">Remove directors</option>
            <option value="meeting">Make the board call a meeting</option>
            <option value="election">Win a board election</option>
            <option value="vote">Count votes on a proposal</option>
            <option value="letter">Send the board a letter many owners sign</option>
          </select>
        </label>
        {split && (
          <label>
            <span className="sr-only">Type of community</span>
            <select value={kind} onChange={(event) => setKind(event.target.value as Kind)}>
              <option value="hoa">HOA (houses or townhomes)</option>
              <option value="condo">Condo</option>
            </select>
          </label>
        )}
      </div>
      {rule && (
        <>
          {facts && (
            <>
              <p className={styles.recordsNote}>
                {state} law ({facts.cite}){facts.scope ? `. ${facts.scope}` : "."}
              </p>
              <dl style={{ display: "grid", gap: 8, margin: 0, textAlign: "left", width: "100%" }}>
                {(Object.keys(FIELD_LABELS) as (keyof typeof FIELD_LABELS)[]).map((k) => (
                  <div key={k}>
                    <dt style={{ fontWeight: 600 }}>{FIELD_LABELS[k]}</dt>
                    <dd style={{ margin: 0 }}>{facts.mechanism[k]}</dd>
                  </div>
                ))}
              </dl>
              {facts.tip && <p className={styles.recordsNote}>{facts.tip}</p>}
            </>
          )}
          {floridaRecall && (
            <p className={styles.recordsNote}>
              <span>Florida uses its own recall form: <a href={RECALL_GUIDE_FL} target="_blank" rel="noreferrer">state recall guide and forms</a>. Send neighbors the note below from your own email.</span>
            </p>
          )}
          {election && voteRule && (
            <ol className={styles.processList}>
              <li>
                <h3>How many homes must take part</h3>
                <p>{quorumLine(vote)}</p>
              </li>
              <li>
                <h3>{byBallot ? "Neighbors send in their ballots" : "Neighbors who can't come sign a proxy"}</h3>
                <p>
                  {voteRule.vote === "bylaws"
                    ? `Proxies count here only if your bylaws allow them (${voteRule.cite}). Tell us and we send the form.`
                    : byBallot ? `${voteRule.ballotNote} (${voteRule.cite})` : "Each one gets the form and a reminder. Saying yes by email is not a proxy, so we count signed forms separately."}
                </p>
              </li>
              <li>
                <h3>You sign up to run</h3>
                <p>We give you the candidate form and deliver it to the board if you ask.</p>
              </li>
              <li>
                <h3>You see who has done it</h3>
                <p>We tell you when you have enough. Too few on the day? Give us the new date and the count carries on.</p>
              </li>
            </ol>
          )}
          {voting && (
            <ol className={styles.processList}>
              <li>
                <h3>Count back from the date</h3>
                <p>Tell us the meeting date. We give you the days to hand out the form, chase the homes that only promised, and have signed proxies in hand.</p>
              </li>
              <li>
                <h3>Neighbors vote by signed proxy or ballot</h3>
                <p>Each proxy says For or Against in the neighbor’s own hand. Where we have not read your state’s rule, we ask first whether your documents allow proxies.</p>
              </li>
              <li>
                <h3>A neighbor can change their mind</h3>
                <p>They get a form that takes an earlier proxy back.</p>
              </li>
              <li>
                <h3>You see who has done it</h3>
                <p>Homes with a signed form in hand, homes coming in person, and homes that only promised.</p>
              </li>
            </ol>
          )}
          {!floridaRecall && !election && !voting && (
          <ol className={styles.processList}>
            <li>
              <h3>Who must sign</h3>
              <p>{mode === "letter" ? "No minimum. The more homes sign, the harder it is to ignore." : "needLine" in rule && rule.needLine ? String(rule.needLine) : petitionNeedLine(rule)}</p>
            </li>
            {budgetTool(state, split ? kind : "hoa") && (
              <li>
                <h3>Fighting a budget or dues increase?</h3>
                <p>{budgetTool(state, split ? kind : "hoa")}</p>
              </li>
            )}
            {developerTool(state) && (
              <li>
                <h3>Developer still runs the board?</h3>
                <p>{developerTool(state)}</p>
              </li>
            )}
            <li>
              <h3>Neighbors sign by email</h3>
              <p>{mode === "letter" ? "One per home. Their email addresses stay private." : "One per home. We tell you when you have enough."}</p>
            </li>
            <li>
              <h3>{mode === "letter" ? "We deliver the letter" : "You send the petition"}</h3>
              <p>
                {mode === "letter" ? "No written answer in 14 days? We send you a follow-up." : removing ? "We watch the deadline and send you the next step." : rule.boardDays
                  ? `It then has ${rule.boardDays} days to call the meeting.`
                  : "If no meeting is set, we send you the next step."}
              </p>
            </li>
          </ol>
          )}
          <div className={styles.idrDraftWrap}>
            <textarea
              className={styles.idrDraft}
              aria-label={floridaRecall ? "Editable note to your neighbors" : "Editable email to FretGone"}
              rows={10}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <DraftLinks
              className={styles.idrOpenMail}
              to={floridaRecall ? "" : "contact@fretgone.com"}
              subject={floridaRecall ? "Can you sign the recall?" : subject}
              body={draft}
              onOpen={() => send("draft_click", reference, `${state} ${split ? kind : "hoa"}`)}
            />
          </div>
          <p className={styles.freeUseNote}>General information, not legal advice.</p>
        </>
      )}
    </div>
  );
}
