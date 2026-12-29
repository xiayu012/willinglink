// 损坏索赔案卷：来龙去脉。对着 hands/open-claim.ts、lib/fretgone/settlement/、app/api/fretgone/settlement/[caseId]/route.ts、
// app/settlement/claim-case.tsx、workers/gmail/claim-confirm.mjs 和 settlement.mjs 写的，那边改了这里一起改。
import postgres from "postgres";
import type { Thing } from "./index";

export const claimFile: Thing = {
  id: "claim_file",
  hand: "open_claim",
  line: "For someone whose home or belongings were damaged and who wants the association to pay: a private claim file that keeps the evidence, helps put an amount on it and, when they press send, emails their proposal to the association.",
  page: [
    "To open it we need their own email address, typed by them, the US state the home is in, and what happened; what they told us goes into the file as written. The association's email is optional.",
    "Opening it contacts nobody else. We email the private link to their address. Whoever has that link can open the file, so it is never shown in this chat. A yes replied to that email, or a code on the page, shows the address is theirs.",
    "On the file page they add photos, the repair estimate or invoice and the association's rules (PDF, JPEG, PNG, WebP, .eml or text, 4 MB at a time), forward related emails to the file's own address, and add notes.",
    "When they press Review my claim, our AI reads those files. It suggests a range only from dollar amounts on a repair estimate or invoice that it can tie to a document or a law about who pays; otherwise it says what is missing.",
    "Then they save the association's email address, write the amount, payment date, what it covers and who repairs, have the email prepared from the review, confirm their own address, and press send. It goes from our mailbox to the association; they are not copied.",
    "The association's replies show on the file page; we do not email this person when one arrives, and nothing is sent again on its own if the association stays silent.",
    "If the association replies ACCEPT with the offer's code, the page makes an agreement PDF. Both sides sign it by their own means, they upload the signed copy, the association pays them the way it pays, and they confirm receipt to close the file.",
    "It does not file anything in court and does not collect or hold money.",
  ],
  now: (key) => status(key),
};

export type Row = {
  verified: boolean; files: number; review: string | null; amount: boolean; hoa: boolean; offer: boolean; draft: boolean;
  sent: boolean; unsure: boolean; replies: number; agreement: boolean; signed: boolean; paid: boolean;
};
/** 数据库里那几格说成一句。 */
export function said(row: Row | undefined): string {
  if (!row) return "";
  const head = `claim file opened; ${row.verified ? "their email is confirmed" : "their email is not confirmed yet"}; `;
  if (row.paid) return `${head}they confirmed the payment, so the file is closed`;
  if (row.signed) return `${head}the signed agreement is uploaded; waiting for them to confirm the payment`;
  if (row.agreement) return `${head}the agreement is prepared; the signed copy is not uploaded yet`;
  const review = !row.review ? "no current review" : row.review === "provider_unavailable" ? "the last review could not run" : row.amount ? "the review suggests an amount" : "the review found too little to suggest an amount";
  const mail = row.sent
    ? `the proposal was sent to the association; ${row.replies ? `${row.replies} repl${row.replies === 1 ? "y" : "ies"} from the association on the page` : "no reply from the association yet"}`
    : row.unsure ? "a send was tried and we have not confirmed it went out"
    : `nothing has been sent to the association; ${row.draft ? "an email to it is prepared and waits for their send" : [!row.hoa && "no association email saved", !row.offer && "no proposal saved"].filter(Boolean).join(", ") || "no email is prepared"}`;
  return `${head}${row.files} file${row.files === 1 ? "" : "s"} added; ${review}; ${mail}`;
}

/**
 * 只认他自己的。邮件里：这个邮箱名下最近那一个案子。网页上：案子没记浏览器号，只认这个浏览器自己聊出来的——
 * 这个浏览器的某一轮记录（plate）里有那个邮箱，且案子是在那一轮回话前几分钟里开的。光打别人的邮箱看不到别人以前的案子。
 */
async function status(key: string): Promise<string> {
  const [, where, who] = /^(web|email):(.+)$/.exec(key) ?? [], url = process.env.POSTGRES_URL?.trim();
  if (!who || !url) return "";
  const sql = postgres(url, { max: 1, idle_timeout: 5 });
  try {
    const mine = where === "email"
      ? sql`select c.id from fretgone.settlement_case c where c.owner_email = ${who.toLowerCase()} order by c.created_at desc limit 1`
      : sql`select c.id from fretgone.funnel_event e join fretgone.settlement_case c
          on c.created_at between e.created_at - interval '6 minutes' and e.created_at and position(c.owner_email in lower(e.detail)) > 0
          where e.flow = 'plate' and e.step = ${key} order by c.created_at desc limit 1`;
    const [row] = await sql<Row[]>`select coalesce(c.data->>'ownerVerified' = 'true', false) as verified,
        (select count(*)::int from fretgone.settlement_evidence v where v.case_id = c.id and v.id::text <> coalesce(c.data->>'signedAgreementFileId', '')) as files,
        c.data->'analysis'->>'status' as review, coalesce(jsonb_typeof(c.data->'analysis'->'proposal') = 'object', false) as amount,
        c.hoa_email is not null as hoa, c.data ? 'offer' as offer, c.data ? 'draft' as draft,
        c.gmail_thread_id is not null as sent, coalesce(c.data->>'sendState' in ('sending', 'unknown'), false) as unsure,
        (select count(*)::int from fretgone.settlement_mail m where m.case_id = c.id and m.party = 'hoa') as replies,
        c.data ? 'agreement' as agreement, c.data ? 'signedAgreementFileId' as signed, c.data ? 'paidAt' as paid
      from fretgone.settlement_case c where c.id in (${mine})`;
    return said(row);
  } finally { await sql.end().catch(() => {}); }
}
