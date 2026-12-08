// 取回银行权限：根据（全部选填的）表格生成董事会决议、会议记录、秘书证明和封面清单。
// 纯函数，不碰网络和数据库。空着的字段留下划线，打印后手写。
//
// 法律依据：银行改授权签字人要什么材料没有法律统一规定，各家银行自定；常见是秘书证明的
// 董事会决议 + 会议记录 + 章程（2026-12-08 调研）。所以文书对全美各州通用，只有核对过
// 法条原文的州（目前加州）才额外写州法提醒，其它州只提醒按本社区章程开会，不编造法条。

import { STATE_CODES, stateName } from "@/lib/fretgone/amendment/law";

export const FIELD_NAMES = [
  "association", "state", "bank", "accountName", "accountLast4", "meetingDate", "meetingPlace",
  "directors", "signers", "viewers", "revoke", "secretary",
] as const;
export type FieldName = (typeof FIELD_NAMES)[number];
export type BankAccessFields = Partial<Record<FieldName, string>>;

const LIMITS: Record<FieldName, number> = {
  association: 150, state: 2, bank: 120, accountName: 150, accountLast4: 4, meetingDate: 40, meetingPlace: 200,
  directors: 600, signers: 600, viewers: 600, revoke: 300, secretary: 100,
};

/** 全部选填：只做长度、字符和州代码检查，返回清洗后的字段；不合法返回 null。 */
export function cleanFields(input: unknown): BankAccessFields | null {
  if (!input || typeof input !== "object") return null;
  const out: BankAccessFields = {};
  for (const name of FIELD_NAMES) {
    const raw = (input as Record<string, unknown>)[name];
    if (raw == null || raw === "") continue;
    if (typeof raw !== "string") return null;
    const value = raw.replace(/\r\n?/g, "\n").trim();
    if (!value) continue;
    if (value.length > LIMITS[name]) return null;
    // PDF 内置字体只支持 WinAnsi，不支持的字符直接拒绝，不偷偷改掉。
    if (/[^\n\x20-\x7e\xa0-\xff‘’“”–—•…]/u.test(value)) return null;
    if (name !== "directors" && name !== "signers" && name !== "viewers" && value.includes("\n")) return null;
    if (name === "state" && !STATE_CODES.includes(value.toUpperCase())) return null;
    if (name === "accountLast4" && !/^\d{1,4}$/.test(value)) return null;
    out[name] = name === "state" ? value.toUpperCase() : value;
  }
  return out;
}

const BLANK = "______________________";
const list = (v: string | undefined) => (v ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
const people = (v: string | undefined, n: number) => {
  const items = list(v);
  return items.length ? items : Array.from({ length: n }, () => BLANK);
};

export type Section = { title: string; lines: string[] };

export function stateNotes(state: string | undefined): string[] {
  if (state === "CA") {
    return [
      "California: the board may act only at a properly noticed board meeting, except in an emergency (Civ. Code 4910). Give members at least 4 days' notice of the meeting (Civ. Code 4920). The online confirmations in this package record that each director agrees the minutes are accurate; they are not a vote outside a meeting.",
      "California: association funds may be held in the association's name or in the manager's name as trustee for the association (Civ. Code 5380). If the account is in the manager's name, ask the bank to move it into the association's name.",
      "California: withdrawals from reserve accounts need the signatures of two directors, or one director and one officer who is not a director (Civ. Code 5510). Name at least two signers.",
      "California: once you can see the account, the board must review the bank statements every month (Civ. Code 5500).",
    ];
  }
  const where = state ? stateName(state) : "your state";
  return [
    `Adopt this resolution at a board meeting called and held the way your bylaws and ${where} law require (notice, quorum, majority). If your bylaws allow the board to act by unanimous written consent instead, every director must sign.`,
  ];
}

export function buildPackage(f: BankAccessFields): Section[] {
  const assoc = f.association || BLANK;
  const bank = f.bank || BLANK;
  const account = [f.accountName ? `"${f.accountName}"` : null, f.accountLast4 ? `ending in ${f.accountLast4}` : null].filter(Boolean).join(" ") || BLANK;
  const date = f.meetingDate || BLANK;
  const signers = people(f.signers, 2);
  const viewers = list(f.viewers);
  const revoke = f.revoke || BLANK;
  const directors = people(f.directors, 4);
  const secretary = f.secretary || BLANK;

  const cover: Section = {
    title: `Bank package for ${assoc}`,
    lines: [
      `Bank: ${bank}`,
      `Account: ${account}`,
      "",
      "What is in this package",
      "1. Board resolution updating who can sign on and view the association's accounts.",
      "2. Minutes of the board meeting that adopted it.",
      "3. Secretary's certificate confirming the resolution and the minutes.",
      "4. Online confirmations from the directors (last page), if they confirmed online.",
      "",
      "Bring these too (banks set their own requirements; call the branch first)",
      "- The association's bylaws and articles of incorporation.",
      "- The association's EIN letter from the IRS.",
      "- A government photo ID for each new signer. Many banks ask each signer to come in person.",
      "- Any signature card or form the bank uses. Some banks use only their own form.",
      "",
      "Before you go",
      ...stateNotes(f.state).map((n) => `- ${n}`),
      "- Blank lines are for handwriting. If the bank wants ink signatures, sign the printed pages.",
      "This package is a template, not legal advice.",
    ],
  };

  const resolution: Section = {
    title: `Resolution of the Board of Directors of ${assoc}`,
    lines: [
      `Adopted at a meeting of the Board of Directors held on ${date}.`,
      "",
      `RESOLVED, that the following persons are authorized signers on all accounts of the association at ${bank}, including account ${account}, with authority to sign checks, approve payments and transfers, and give the bank instructions on behalf of the association:`,
      ...signers.map((s) => `    ${s}`),
      "",
      ...(viewers.length
        ? ["RESOLVED, that the following persons are authorized to receive statements and to have view-only online banking access to these accounts:", ...viewers.map((s) => `    ${s}`), ""]
        : []),
      `RESOLVED, that all signing, payment and online banking authority previously given to ${revoke} on these accounts is revoked, effective immediately. ${revoke} may keep view-only access only if the Board later approves it in writing.`,
      "",
      "RESOLVED, that statements for these accounts shall be sent to the association's mailing address or to the persons named above, and that the bank may rely on this resolution until it receives written notice from the Board that it has been changed.",
      "",
      "RESOLVED, that the officers of the association are authorized to sign any forms the bank requires to carry out this resolution.",
    ],
  };

  const minutes: Section = {
    title: `Minutes of the Board of Directors meeting of ${assoc}`,
    lines: [
      `Date: ${date}`,
      `Place: ${f.meetingPlace || BLANK}`,
      "Directors present:",
      ...directors.map((d) => `    ${d}`),
      "",
      "A quorum of the Board was present. The meeting was called to order.",
      `The Board discussed access to the association's accounts at ${bank}. Upon a motion duly made and seconded, the Board adopted the attached resolution updating the authorized signers and online banking access and revoking the authority of ${revoke}.`,
      "Vote: For ____   Against ____   Abstain ____",
      "There being no further business, the meeting was adjourned.",
      "",
      `Recorded by: ${secretary}, Secretary`,
    ],
  };

  const certificate: Section = {
    title: "Secretary's Certificate",
    lines: [
      `I, ${secretary}, certify that I am the Secretary of ${assoc}; that the attached resolution was adopted by the Board of Directors at a meeting held on ${date}, at which a quorum was present; that the attached minutes accurately record that meeting; and that the resolution has not been amended or revoked and remains in full force.`,
      "",
      "Specimen signatures of the authorized signers:",
      ...signers.map((s) => `    ${s}:  ____________________________`),
      "",
      "Secretary signature: ____________________________    Date: ______________",
    ],
  };

  return [cover, resolution, minutes, certificate];
}
