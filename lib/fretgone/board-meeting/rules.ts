// AI 秘书会议：纯函数（时间窗口、表决结果、文件字段），不碰网络和数据库。
//
// 法律（最小必要、全美通用；加州为核对过的最严参考）：
// - 加州 Civ. Code 4920：董事会会议至少提前 4 天通知 → 统一要求会议时间至少在 4 天后。
// - 加州 Civ. Code 4926：可全程线上开会；通知写清入会方式、技术支持联系方式、电话入会；董事表决须逐人点名。
//   → 每位董事在自己的链接上表决并留名，就是逐人点名记录。只在会议时间窗口内接受表决。
// - 法律要求的是文字会议记录，不要求录音录像（加州录音须全员同意），所以不录音。
import type { BankAccessFields } from "@/lib/fretgone/bank-access/documents";

export const NOTICE_DAYS = 4;
export const VOTE_OPENS_MIN = 10;
export const VOTE_CLOSES_HOURS = 3;

export function validMeetingTime(at: Date, now = new Date()) {
  const ms = at.getTime() - now.getTime();
  return Number.isFinite(ms) && ms >= NOTICE_DAYS * 864e5 && ms <= 60 * 864e5;
}

export function votingState(at: Date, now = new Date()): "before" | "open" | "closed" {
  const t = now.getTime() - at.getTime();
  if (t < -VOTE_OPENS_MIN * 6e4) return "before";
  if (t > VOTE_CLOSES_HOURS * 36e5) return "closed";
  return "open";
}

export type Member = {
  email: string; name: string | null; willing_signer: boolean; willing_secretary: boolean;
  vote: "yes" | "no" | null; manager_choice: "keep" | "revoke" | null; signed_name: string | null;
};

export function displayName(m: Member) { return m.name || m.email; }

/** 过半数董事投赞成即通过（同时满足过半数出席）；物业权限按赞成票中多数的选择，平局保留。 */
export function outcome(members: Member[]) {
  const yes = members.filter((m) => m.vote === "yes");
  const no = members.filter((m) => m.vote === "no");
  const passed = yes.length * 2 > members.length;
  const revoke = yes.filter((m) => m.manager_choice === "revoke").length;
  const managerAccess: "keep" | "revoke" = revoke * 2 > yes.length ? "revoke" : "keep";
  const signers = members.filter((m) => m.willing_signer).map(displayName);
  const secretary = members.find((m) => m.willing_secretary) ?? null;
  return { passed, yes: yes.length, no: no.length, absent: members.length - yes.length - no.length, managerAccess, signers, secretary };
}

export function formatWhen(at: Date, tz: string) {
  try {
    return new Intl.DateTimeFormat("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: tz, timeZoneName: "short" }).format(at).replace(/[\u202f\u2009\u00a0]/g, " ");
  } catch {
    return at.toUTCString();
  }
}

export function packageFields(members: Member[], at: Date, tz: string, meetUrl: string | null): BankAccessFields {
  const o = outcome(members);
  const present = members.filter((m) => m.vote).map(displayName);
  return {
    meetingDate: formatWhen(at, tz),
    meetingPlace: meetUrl ? `By video and telephone conference (${meetUrl})` : "By video and telephone conference",
    directors: present.join("\n"),
    signers: o.signers.join("\n"),
    secretary: o.secretary?.signed_name || (o.secretary ? displayName(o.secretary) : undefined),
    managerAccess: o.managerAccess,
    voteTally: `For ${o.yes}   Against ${o.no}   Absent ${o.absent} (roll call)`,
    signedOn: o.secretary?.signed_name ? formatWhen(new Date(), tz) : undefined,
  };
}
