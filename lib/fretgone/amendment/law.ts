// 修改章程：法律规则与门槛计算（纯函数，不碰网络/数据库）。
// 来源：Fla. Stat. 720.306、720.303（2024 版，flsenate.gov）。目前只收录佛州；
// 其它州一律提示「以本社区章程为准」，不编造门槛。

export type AmendmentLaw = {
  state: string;
  supported: boolean;
  /** 通过修订需要的赞成比例；章程另有规定时以章程为准。 */
  passFraction: { num: number; den: number } | null;
  /** 业主联合召集特别会议所需的投票权比例（章程另有规定时以章程为准）。 */
  specialMeetingFraction: { num: number; den: number } | null;
  noticeDays: number | null;
  notes: string[];
};

const FL: AmendmentLaw = {
  state: "FL",
  supported: true,
  passFraction: { num: 2, den: 3 },
  specialMeetingFraction: { num: 1, den: 10 },
  noticeDays: 14,
  notes: [
    "Fla. Stat. 720.306(1)(b): unless your governing documents or law say otherwise, an amendment needs the affirmative vote of two-thirds of the voting interests.",
    "720.306(1)(e): the proposal must contain the full text of the provision to be amended, and it takes effect when recorded in the county's public records.",
    "720.306(3): a special meeting of members must be held when called by the board or by at least 10 percent of the total voting interests, unless the governing documents set a different percentage.",
    "720.306(5): notice of a meeting is due at least 14 days ahead by default, and may be sent electronically only to members who consented in writing.",
    "720.303(5): owners may inspect the member roster but the association must withhold owners' email addresses and phone numbers. That is why this request asks the board to forward the invitation instead of giving residents each other's contact details.",
    "A click on an email link is not a vote. 720.306 does not provide for voting by email or written consent in place of a meeting, so responses here only show support.",
  ],
};

export function lawFor(state: string): AmendmentLaw {
  if (state.toUpperCase() === "FL") return FL;
  return {
    state: state.toUpperCase(),
    supported: false,
    passFraction: null,
    specialMeetingFraction: null,
    noticeDays: null,
    notes: [
      "We have not reviewed this state's rules for amending HOA governing documents. Use the amendment, meeting and voting provisions of your own declaration and bylaws, and ask a local attorney before relying on any threshold.",
    ],
  };
}

const ceilFrac = (total: number, f: { num: number; den: number }) => Math.ceil((total * f.num) / f.den);

export type Thresholds = { total: number; specialMeeting: number | null; pass: number | null };

/** total = 社区全部投票权数（通常是房屋数）。 */
export function thresholds(law: AmendmentLaw, total: number | null): Thresholds | null {
  if (!total || !Number.isInteger(total) || total < 1) return null;
  return {
    total,
    specialMeeting: law.specialMeetingFraction ? Math.max(1, ceilFrac(total, law.specialMeetingFraction)) : null,
    pass: law.passFraction ? ceilFrac(total, law.passFraction) : null,
  };
}

export type SupportSummary = { supporting: number; notNow: number; questions: number; units: number };

export function progress(t: Thresholds | null, s: SupportSummary) {
  return {
    ...s,
    toSpecialMeeting: t?.specialMeeting != null ? Math.max(0, t.specialMeeting - s.supporting) : null,
    toPass: t?.pass != null ? Math.max(0, t.pass - s.supporting) : null,
  };
}
