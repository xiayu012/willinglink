"use client";

import { courtRoute } from "@/lib/fretgone/court-records/states";
import { useEffect, useState } from "react";
import { usePrefill } from "./use-prefill";
import { escalationTag, newEscalationRef } from "@/workers/gmail/thread-tags.mjs";
import { ArrowUpRight } from "lucide-react";
import styles from "./home.module.css";
import { MailOptions } from "./mail-options";

const providers = ["Gmail", "Outlook / Hotmail", "Other"];

const stateLaws: Record<string, { citation: string; note?: string }> = {
  Alabama: {
    citation: "Ala. Code §35-8A-318",
    note: "The cited provision applies to condominiums; other HOAs may be covered by different law or governing documents.",
  },
  Alaska: {
    citation: "Alaska Stat. §34.08.490",
    note: "The cited provision applies to communities covered by Alaska’s Uniform Common Interest Ownership Act.",
  },
  Arizona: { citation: "A.R.S. §§33-1258 and 33-1805" },
  Arkansas: {
    citation: "Ark. Code §4-28-218",
    note: "The cited provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  California: { citation: "California Civil Code §§5200–5210" },
  Colorado: {
    citation: "Colorado Revised Statutes §38-33.3-317",
    note: "For the statutory request procedure, send this in writing by certified mail, return receipt requested.",
  },
  Delaware: { citation: "25 Del. C. §81-318", note: "Common-interest communities" },
  Connecticut: {
    citation: "Conn. Gen. Stat. §47-260",
    note: "The cited provision applies to common-interest communities.",
  },
  Florida: {
    citation: "Florida Statutes §§718.111(12) and 720.303(4)–(5)",
    note: "For a rebuttable presumption of willful noncompliance, the written request must be sent by certified mail, return receipt requested.",
  },
  Illinois: {
    citation: "765 ILCS 160/1-30 and 1-45; 765 ILCS 605/19",
  },
  Georgia: {
    citation: "O.C.G.A. §§14-3-1602 and 14-3-1620",
    note: "The cited nonprofit-corporation provisions apply when the HOA is incorporated as a nonprofit and the homeowner is a member.",
  },
  Hawaii: {
    citation: "Haw. Rev. Stat. §421J-7",
    note: "The cited provision applies to planned community associations.",
  },
  Idaho: {
    citation: "Idaho Code §30-30-1102",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Indiana: {
    citation: "Ind. Code §23-17-27-2",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Iowa: {
    citation: "Iowa Code §504.1602",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Kansas: {
    citation: "Kan. Stat. Ann. §58-4616",
    note: "The cited provision applies to communities covered by the Kansas Uniform Common Interest Owners Bill of Rights Act.",
  },
  Kentucky: {
    citation: "KRS §273.233",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Louisiana: {
    citation: "La. R.S. §12:223",
    note: "The cited provision applies to voting members of corporations.",
  },
  Maine: {
    citation: "33 M.R.S. §1603-118",
    note: "Condominiums; the law calls for 10 days’ written notice.",
  },
  Maryland: { citation: "Md. Code, Real Prop. §11B-112" },
  Massachusetts: {
    citation: "Mass. Gen. Laws ch. 183A, §10(c)",
    note: "The cited provision applies to condominiums; other HOAs may be covered by different law or governing documents.",
  },
  Michigan: { citation: "MCL §559.157", note: "Condominiums" },
  Minnesota: {
    citation: "Minn. Stat. §515B.3-118",
    note: "The cited provision applies to communities under the Minnesota Common Interest Ownership Act.",
  },
  Mississippi: {
    citation: "Miss. Code Ann. §79-11-285",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Missouri: {
    citation: "Mo. Rev. Stat. §355.821",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Montana: {
    citation: "Mont. Code Ann. §35-2-907",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Nebraska: {
    citation: "Neb. Rev. Stat. §21-19,166",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  "New Hampshire": {
    citation: "N.H. Rev. Stat. §356-B:37",
    note: "The cited provision applies to condominiums; other HOAs may be covered by different law or governing documents.",
  },
  "New Jersey": {
    citation: "N.J. Stat. §15A:5-24",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  "New Mexico": {
    citation: "N.M. Stat. §53-8-51",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  "New York": {
    citation: "N.Y. Not-for-Profit Corp. Law §621",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Nevada: { citation: "NRS §§116.31175 and 116.3118" },
  "North Carolina": {
    citation: "N.C. Gen. Stat. §§47F-3-118 and 47C-3-118",
  },
  "North Dakota": {
    citation: "N.D.C.C. §10-33-80",
    note: "The cited provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Ohio: {
    citation: "Ohio Rev. Code §§5311.091 and 5312.07",
  },
  Oklahoma: {
    citation: "Okla. Stat. tit. 18, §1065",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Oregon: { citation: "ORS §§94.670 and 100.480" },
  Pennsylvania: { citation: "68 Pa.C.S. §§3316 and 5316" },
  "Rhode Island": {
    citation: "R.I. Gen. Laws §34-36.1-3.18",
    note: "The cited provision applies to communities under Rhode Island’s Common Interest Ownership Act.",
  },
  "South Carolina": {
    citation: "S.C. Code §33-31-1602",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  "South Dakota": {
    citation: "S.D. Codified Laws §47-28-20",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Tennessee: {
    citation: "Tenn. Code §66-27-512",
    note: "The cited provision applies to condominiums; other HOAs may be covered by different law or governing documents.",
  },
  Texas: {
    citation: "Texas Property Code §209.005",
    note: "Texas requires a records request by certified mail to the HOA address in its management certificate; this email alone does not meet that delivery requirement.",
  },
  Utah: { citation: "Utah Code §§57-8a-227 and 57-8-17" },
  Vermont: {
    citation: "11B V.S.A. §16.02",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Virginia: { citation: "Virginia Code §55.1-1815" },
  Washington: {
    citation: "RCW 64.38.045 or RCW 64.90.495",
    note: "Which statute applies depends on when the community was formed or whether it opted into the newer law.",
  },
  "West Virginia": {
    citation: "W. Va. Code §31E-15-1502",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Wisconsin: {
    citation: "Wis. Stat. §181.1602",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
  Wyoming: {
    citation: "Wyo. Stat. §17-19-1602",
    note: "The nonprofit-corporation provision applies when the HOA is a nonprofit corporation and the homeowner is a member.",
  },
};

// 2026-12-10 用 Reddit 案例丰富：业主要的常常不是整套财务记录，而是某一份——
// 强制宽带合同的价格和退出条款（TX）、物业合同（SC）、授权砍树的会议纪要（砍树案）、
// 一笔 $7k 赔偿扣款的发票和证据（IL）。同一条州法记录权都能用，只是草稿要点名那一份。
// 2026-12-11 加州两帖（1yhbi2n、1ybchd4）：买家贷款被拒，因为 HOA 拿不出阳台检查报告；卖家也卖不掉。
// 加州 Civ. Code §5551 要求公寓在 2025-01-01 前做完阳台等外部高架构件检查、每 9 年一次，报告要留档。
// 2026-12-11 晚 新罕布什尔 1yeku0a：协会多年前被告、输了官司，从没告诉业主。加「协会涉及的诉讼」，
// 并去掉 contract / minutes / invoice 里残留的 [方括号]（信不留方括号的规矩）。
// 2026-12-12 加州 1yisdi7：大额水电费几个月后才被发现，账户在物业手里，董事会设不了提醒。
// 加州 1yiqdo3（50 户）：物业人员一换再换，董事会每次重讲一遍未结的事。这两项是董事会写给物业经理的，不需要选州。
const toManager = (need: Need) => need === "utilities" || need === "openitems";
// 2026-12-11 佛州 1y2x2z7 / 1ya57u0：被指控遛狗不清理，HOA 不给录像，又口头说"只能走人行道"，业主找不到这条规定。
const needs = {
  financial: "Financial records",
  contract: "A contract",
  minutes: "Minutes of a decision",
  invoice: "Invoices behind a charge",
  inspection: "Balcony inspection and reserve study",
  evidence: "The rule and evidence behind a warning",
  lawsuit: "Lawsuits the association is part of",
  reserves: "Reserve study and the records behind the financial report",
  utilities: "Board: utility bills and high-use alerts",
  openitems: "Board: one list of open issues from our manager",
} as const;
type Need = keyof typeof needs;

function makeDraft(citation: string, need: Need = "financial", state = "") {
  if (need === "utilities") {
    return "Hi,\n\nOn behalf of the board: a large utility bill can sit for months before anyone on the board sees it. Could you do three things?\n- Give the board view access to each utility account.\n- Turn on high-use alerts and send them to the board too. If a utility has no alerts, please tell us.\n- Send us the last 12 months of bills, and copy us on each new one when it arrives.\n\nPlease reply to all. Thank you.";
  }
  if (need === "openitems") {
    return "Hi,\n\nOn behalf of the board: we want nothing to get lost when staff change. Could you send us one list of every open issue and project, with these for each?\n- what it is\n- who has it now\n- the last step and its date\n- the next step and when it is due\n\nPlease update it before each board meeting. Reply to all. Thank you.";
  }
  const ask: Record<Need, string> = {
    financial: "the HOA’s current budget, latest annual financial statements, and financial records from the past three fiscal years",
    contract: "a copy of the contract I am asking about, including the price, the term, how it can be ended or opted out of, and any disclosure that a director or the developer has an interest in the vendor",
    minutes: "the minutes, written consents and votes of the board that authorized the decision I am asking about, and the notice of the meeting where it was decided",
    invoice: "the invoices, estimates, photos and reports supporting the charge on my account that I am asking about",
    lawsuit: "",
    reserves: "",
    utilities: "",
    openitems: "",
    evidence: "the exact rule I am said to have broken, with the date the board adopted it and the minutes of that meeting, and the evidence behind the warning I received, including any photos or video,",
    inspection: `the most recent inspection reports for balconies, decks and other exterior elevated elements${state === "California" ? " (including the inspection required by California Civil Code §5551)" : ""}, the latest reserve study, and any repair plan, bids or timeline for the work they recommend`,
  };
  // 2026-12-12 加州 1yis3kx：储备金只有应有的 16%，年度财报晚发、数字对不上，董事一直说「不打算加摊派」。
  // 要的是能自己核对的底稿，而不是一份封面写着「没问题」的报告。
  if (need === "reserves") {
    return `Dear HOA Board,\n\nUnder ${citation}, as applicable, I request:\n- the full current reserve study, with the site-visit date${state === "California" ? ", and the reserve funding plan (Civil Code §5560)" : " and the reserve funding plan"}\n- the annual financial report exactly as the accountant issued it, with the accountant's letter\n- the bank statements and bank reconciliations for the operating and reserve accounts for the last 12 months\n- the minutes and recorded votes of every board meeting in the last three years where reserves, dues or special assessments were discussed\n\nPlease send electronic copies or let me know how I can inspect them.`;
  }
  if (need === "lawsuit") {
    return `Dear HOA Board,\n\nUnder ${citation}, as applicable, I request these records for each lawsuit the association has been part of in the past five years:\n- the complaint\n- any judgment or settlement\n- the engagement letter with the association's lawyer\n- the legal invoices and the amounts paid\n\nIf some pages are privileged, please send the rest and list what was withheld. Please send electronic copies or let me know how I can inspect them.`;
  }
  return `Dear HOA Board,\n\nI request ${ask[need]} available for homeowner inspection under ${citation}, as applicable. Please send electronic copies or let me know how I can inspect them.${need === "evidence" ? "\n\nPlease keep any video of the incident and do not delete it while this is open." : ""}`;
}

export function RecordsRequestPreview() {
  const [state, setState] = useState("");
  const [provider, setProvider] = useState("");
  const [mobile, setMobile] = useState(false);
  const [drafts, setDrafts] = useState<Partial<Record<string, string>>>({});
  const [need, setNeed] = useState<Need>("financial");
  // 搜索框导购问清的内容自动填进来（见 use-prefill.ts）。
  usePrefill("records", (v, all) => {
    if (v.state) setState(v.state);
    if (typeof all.need === "string" && all.need in needs) setNeed(all.need as Need);
  });

  useEffect(() => {
    const media = window.matchMedia("(pointer: coarse)");
    const update = () => setMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const law = state ? stateLaws[state] : undefined;
  const draftKey = `${state}:${need}`;
  const ready = Boolean(law) || toManager(need);
  // 2026-12-18 jimmy：信里写明后果。只有查得到法院路线的州才写。
  const next = courtRoute(state) ? "\n\nIf the records are not provided in the time the law allows, I will file to have a court or the enforcing agency order them, and ask for what the law provides." : "";
  const draft = ready ? drafts[draftKey] ?? makeDraft(law?.citation ?? "", need, state) + next : "";
  const subjectBase = need === "utilities" ? "Utility bills and high-use alerts" : need === "openitems" ? "Our open issues list" : need === "financial" || need === "invoice" ? "HOA Financial Records Request" : "HOA Records Request";
  // 带升级接力的标签：抄送我们的这封信开始记时，14 天没回给业主下一步（workers/gmail/escalation.mjs）。
  const [followRef] = useState(() => newEscalationRef());
  const subject = `${subjectBase} ${escalationTag(followRef)}`;

  const params = new URLSearchParams({
    cc: "contact@fretgone.com",
    subject,
    body: draft,
  });
  const emailUrl =
    !mobile && provider === "Gmail"
      ? `https://mail.google.com/mail/?view=cm&fs=1&${params.toString()}`
      : !mobile && provider === "Outlook / Hotmail"
        ? `https://outlook.live.com/mail/0/deeplink/compose?${new URLSearchParams({
            cc: "contact@fretgone.com",
            subject,
            body: draft,
          }).toString()}`
        : `mailto:?${params.toString()}`;
  const opensWebMail =
    !mobile && (provider === "Gmail" || provider === "Outlook / Hotmail");

  return (
    <div className={styles.idrFields}>
      <div className={styles.recordsNote}>
        <label>
          <span className="sr-only">Select your property state</span>
          <select
            value={state}
            onChange={(event) => setState(event.target.value)}
          >
            <option value="" disabled>
              Select your state
            </option>
            {Object.keys(stateLaws)
              .sort((a, b) => a.localeCompare(b))
              .map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
          </select>
        </label>
        <label>
          <span className="sr-only">What do you need?</span>
          <select value={need} onChange={(event) => setNeed(event.target.value as Need)}>
            {(Object.keys(needs) as Need[]).map((k) => (
              <option key={k} value={k}>
                {needs[k]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!mobile && (
        <fieldset className={styles.idrProviders}>
          <legend>Which email provider do you use?</legend>
          <div>
            {providers.map((option) => (
              <label key={option}>
                <input
                  type="radio"
                  name="records-email-provider"
                  value={option}
                  checked={provider === option}
                  onChange={(event) => setProvider(event.target.value)}
                />
                {option}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className={styles.idrDraftWrap}>
        <textarea
          className={styles.idrDraft}
          aria-label="Editable financial records request email"
          rows={8}
          value={draft}
          onChange={(event) => {
            setDrafts((previous) => ({
              ...previous,
              [draftKey]: event.target.value,
            }));
          }}
          placeholder="Choose your state to prepare the email."
        />
        <a
          className={styles.idrOpenMail}
          href={ready ? emailUrl : undefined}
          aria-disabled={!ready}
          onClick={(event) => {
            if (!ready) event.preventDefault();
          }}
          target={opensWebMail ? "_blank" : undefined}
          rel={opensWebMail ? "noopener noreferrer" : undefined}
        >
          Open email draft <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
      {/* 法条要求挂号信的州：同样给“自己寄 / 代寄”两个选项。 */}
      {ready && law?.note?.includes("certified mail") && (
        <MailOptions
          letter={draft}
          onPick={(step) => {
            navigator.sendBeacon?.("/api/fretgone/event", new Blob([JSON.stringify({ flow: "records_mail", step, ref: followRef.slice(0, 12).toLowerCase().replace(/[^a-z0-9]/g, "0").padEnd(6, "0"), detail: state })], { type: "application/json" }));
          }}
        />
      )}
    </div>
  );
}
