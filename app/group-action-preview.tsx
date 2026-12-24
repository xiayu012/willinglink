"use client";

import { useEffect, useState } from "react";
import { DraftLinks } from "./webmail-links";
import { FillIn, type Field } from "./fill-in";
import { usePrefill } from "./use-prefill";
import { groupActionLetter, GROUP_GOALS, GROUP_TO } from "@/workers/gmail/group-action.mjs";
import styles from "./home.module.css";

// 首页浮层：业主一起办一件事（2026-12-17 jimmy：Zoom 是大家一起开会，我们是大家一起做具体的事）。先做「一起解散或修改章程」：
// 解散要全体业主投票、要律师、要贷款方，一个人做不了。三封草稿：给其他业主的邀请、给律师的合聘询价、给贷款方的通知和询问。
// 没有后台流程、不引法条、不给法律意见：业主从自己的邮箱发。
const send = (step: string, ref: string, detail?: string) => {
  const data = JSON.stringify({ flow: "group_action", step, ref, detail });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
};

// 默认关：group_case/group_reply 两张表建好、poller 部署后，设 NEXT_PUBLIC_FRETGONE_GROUP_TALLY=1 重新部署页面，才抄送我们并数邻居的回复。
const TALLY = process.env.NEXT_PUBLIC_FRETGONE_GROUP_TALLY === "1";

const FIELDS: Field[] = [
  { key: "ask", label: "What you ask the board to do (e.g. repair the front gate), or the question for all owners (e.g. Should we repaint the clubhouse beige)" },
  { key: "signers", label: "Owners signing the joint letter, separated by semicolons (e.g. Ana Ruiz, Unit 3; Ben Lee, Unit 5)" },
  { key: "why", label: "Why (one short line, e.g. The declaration is out of date)" },
  { key: "hoaName", label: "HOA name" },
  { key: "name", label: "Your name" },
  { key: "home", label: "Your address or unit" },
];

export function GroupActionPreview() {
  const [goal, setGoal] = useState("dissolve");
  const [who, setWho] = useState("owners");
  const [to, setTo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState("");
  const [reference] = useState(() => Math.random().toString(36).slice(2, 10));
  // 征询页带过来的各户经过（owner-survey/[key]/joint.tsx），只进给董事会的那封。
  const [accounts, setAccounts] = useState("");
  // 聊天里已经问清的答案：目标、写给谁、各个填写项，自动填好。
  usePrefill("group-action", (v) => {
    if (v.goal && v.goal in GROUP_GOALS) setGoal(v.goal);
    if (v.audience && v.audience in GROUP_TO) setWho(v.audience);
    if (v.to) setTo(v.to);
    if (v.accounts) setAccounts(v.accounts);
    setValues((x) => ({ ...x, ...Object.fromEntries(FIELDS.map((f) => [f.key, v[f.key]]).filter(([, val]) => val)) }));
  });
  useEffect(() => {
    setDraft(groupActionLetter({ ...values, accounts, goal, to: who, counted: TALLY && who === "owners" }));
  }, [values, accounts, goal, who]);
  return (
    <div className={styles.idrFields}>
      <ol className={styles.processList}>
        <li>
          <h3>Invite the other owners</h3>
          <p>Dissolving an association or changing its documents usually takes a vote of the owners. The first letter asks your neighbors whether they want to look into it and whether they would share the cost of a lawyer.</p>
        </li>
        <li>
          <h3>Invite a lawyer, together</h3>
          <p>The second letter asks a lawyer for a group engagement: experience, fee for an initial review, how the fee is shared, the documents needed.</p>
        </li>
        <li>
          <h3>Or ask the board together</h3>
          <p>Choose "Ask the board for something together" to write a joint letter that several owners sign, and an invitation asking neighbors to co-sign. A request signed by several owners is harder to ignore.</p>
        </li>
        <li>
          <h3>Or ask all owners one question</h3>
          <p>Choose "Ask the owners one question and count the answers" for a short poll, from an owner or a board member. Neighbors answer Yes, No or "more information" with Reply all, and we email you the totals in 7 days. It is a poll, not a vote under your documents.</p>
        </li>
        <li>
          <h3>Tell the lender early</h3>
          <p>The third letter tells lenders the owners are considering it and asks whether they need notice or approval. We give no legal advice and cite no law.</p>
        </li>
      </ol>
      <div className={styles.recordsNote}>
        <label>
          <span className="sr-only">What the owners want to do</span>
          <select value={goal} onChange={(event) => { setGoal(event.target.value); send("goal_chosen", reference, event.target.value); }}>
            {Object.entries(GROUP_GOALS as Record<string, string>).map(([key, label]) => (
              <option key={key} value={key}>
                {label.charAt(0).toUpperCase() + label.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Who you are writing to</span>
          <select value={who} onChange={(event) => setWho(event.target.value)}>
            {Object.entries(GROUP_TO as Record<string, string>).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <input type="email" multiple placeholder="Their emails" value={to} onChange={(event) => setTo(event.target.value)} />
      </div>
      <FillIn fields={FIELDS} values={values} onChange={(k, v) => setValues((x) => ({ ...x, [k]: v }))} />
      <div className={styles.idrDraftWrap}>
        <textarea className={styles.idrDraft} aria-label="Editable group letter" rows={16} value={draft} onChange={(event) => setDraft(event.target.value)} />
        <DraftLinks watch={who === "board" ? true : TALLY && who === "owners" ? "group" : false} className={styles.idrOpenMail} to={to} subject={who === "lawyer" ? "Request: a group of owners seeks your advice" : who === "lender" ? "Notice: owners are considering a change to the community documents" : who === "board" ? "Request from a group of owners" : goal === "request" ? "Neighbors: please co-sign a request to the board" : goal === "poll" ? "A question for all owners" : "Neighbors: let us look into this together"} body={draft} onOpen={() => send("draft_click", reference, who)} />
      </div>
    </div>
  );
}
