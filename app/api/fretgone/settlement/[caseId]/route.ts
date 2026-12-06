import { randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import {
  findSentGmailMessage,
  GmailSendError,
  type GmailSendResult,
  sendGmailMessage,
} from "@/lib/fretgone/gmail-send";
import { readBoundedJson } from "@/lib/fretgone/inspection/request";
import { analyzeSettlement } from "@/lib/fretgone/settlement/analysis";
import { extractSettlementEvidence } from "@/lib/fretgone/settlement/analysis-evidence";
import { researchSettlement } from "@/lib/fretgone/settlement/research";
import {
  fetchSignedAgreement,
  recoverEnvelope,
  requestSignatures,
  signatureStatus,
  signingConfigured,
  SigningRequestError,
} from "@/lib/fretgone/settlement/signing";
import {
  acceptedOffer,
  type CaseData,
  type CaseRecord,
  digest,
  type Evidence,
  findCase,
  forwardAddress,
  insertEvidence,
  type Mail,
  readFiles,
  settlementDb,
  uploadLimit,
} from "@/lib/fretgone/settlement/store";

export const runtime = "nodejs";
export const maxDuration = 60;
type Context = { params: Promise<{ caseId: string }> };
const email = z.string().email().max(254);
const command = z
  .object({
    version: z.number().int().positive(),
    action: z.enum([
      "message",
      "hoa_email",
      "request_analysis",
      "offer",
      "draft_email",
      "send_email",
      "check_email_delivery",
      "agreement",
      "send_agreement",
      "check_signatures",
      "payment_received",
      "verify_owner",
      "request_verification",
    ]),
    text: z.string().trim().max(8000).optional(),
    scope: z.string().trim().max(2500).optional(),
    paymentDue: z.string().date().optional(),
    repairResponsibility: z.string().trim().max(2500).optional(),
  })
  .strict();

function json(value: unknown, status = 200) {
  return Response.json(value, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
const bad = (error: string, status = 400) => json({ error }, status);
const dollars = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    cents / 100
  );

function attachment(body: BodyInit, type: string, name: string) {
  const filename = encodeURIComponent(name.toWellFormed()).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16)}`
  );
  return new Response(body, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": type,
      "Content-Disposition": `attachment; filename*=UTF-8''${filename}`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function handle(request: Request, context: Context, write: boolean) {
  const { caseId } = await context.params;
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
  if (!token || !z.string().uuid().safeParse(caseId).success)
    return bad("Case not found.", 404);
  const sql = settlementDb();
  try {
    const record = await findCase(sql, caseId, token);
    if (!record) return bad("Case not found.", 404);
    if (!write) {
      const query = new URL(request.url).searchParams;
      const evidenceId = query.get("evidence");
      if (evidenceId !== null) {
        if (!z.string().uuid().safeParse(evidenceId).success)
          return bad("File not found.", 404);
        const [file] = await sql<{ original: Buffer; name: string }[]>`
          select original,name from fretgone.settlement_evidence
          where id=${evidenceId} and case_id=${caseId}`;
        if (!file) return bad("File not found.", 404);
        return attachment(
          new Uint8Array(file.original),
          "application/octet-stream",
          file.name || "evidence"
        );
      }
      if (query.get("document") === "signed") {
        const { ownerVerified, signedAt, envelopeId } = record.data;
        if (!ownerVerified || !signedAt || !envelopeId)
          return bad("Signed agreement not found.", 404);
        return attachment(
          await fetchSignedAgreement(envelopeId),
          "application/pdf",
          "signed-settlement.pdf"
        );
      }
    }
    const mail = await sql<
      Mail[]
    >`select gmail_message_id,party,rfc_message_id,subject,body,received_at
      from fretgone.settlement_mail where case_id=${caseId} order by received_at,gmail_message_id`;
    const { data } = record;
    const accepted = acceptedOffer(record, mail);
    const status = data.paidAt
      ? "closed"
      : data.signedAt
        ? "awaiting_payment"
        : data.envelopeId || data.sendingAgreement
          ? "awaiting_signatures"
          : accepted
            ? "agreement_ready"
            : record.gmail_thread_id
              ? "negotiating"
              : "gathering_evidence";
    if (!write) {
      const evidence =
        await sql`select id,name,type from fretgone.settlement_evidence where case_id=${caseId} order by created_at desc,id desc`;
      return json({
        caseId,
        state: record.state,
        summary: record.summary,
        hoaEmail: record.hoa_email,
        version: record.version,
        status,
        evidence,
        analysis: data.analysis,
        offer: data.offer,
        draft: data.draft,
        agreement: data.agreement,
        ownerVerified: Boolean(data.ownerVerified),
        lastSigningIssue: data.lastSigningIssue,
        emailDeliveryPending: Boolean(data.pendingMail),
        signedAgreementAvailable: Boolean(
          data.ownerVerified && data.signedAt && data.envelopeId
        ),
        forwardAddress: forwardAddress(record.forward_key),
        events: [
          ...mail.map((row) => ({
            type: row.party === "hoa" ? "HOA email" : "Forwarded email",
            at: row.received_at,
            text: row.body,
          })),
          ...(data.ownerNotes || []).map((note) => ({
            type: "Owner update",
            at: note.at,
            text: note.text,
          })),
          ...(data.sentMail || []).map((entry) => ({
            type: "Email sent to HOA",
            at: entry.at,
            text: entry.body,
          })),
          ...(data.priorEnvelopes || []).map((entry) => ({
            type:
              entry.status === "declined"
                ? "Agreement declined"
                : "Signature request canceled",
            at: entry.at,
          })),
          ...(data.signedAt
            ? [{ type: "Agreement signed", at: data.signedAt }]
            : []),
          ...(data.paidAt
            ? [{ type: "Owner confirmed payment", at: data.paidAt }]
            : []),
        ].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime()),
      });
    }
    const save = async (next: CaseData, row: CaseRecord = record) => {
      const [updated] = await sql<
        { version: number }[]
      >`update fretgone.settlement_case
        set data=${JSON.stringify(next)}::text::jsonb,version=version+1
        where id=${caseId} and version=${row.version} returning version`;
      return updated?.version;
    };
    if (
      request.headers.get("content-type")?.startsWith("multipart/form-data")
    ) {
      if (Number(request.headers.get("content-length")) > uploadLimit + 48_000)
        return bad("Uploads must total 4 MB or less.", 413);
      const form = await request.formData();
      if (Number(form.get("version")) !== record.version)
        return bad("The case changed. Refresh and try again.", 409);
      if (data.paidAt) return bad("This case is closed.", 409);
      const files = await readFiles(form);
      const updated = await sql.begin(async (tx) => {
        const [row] =
          await tx`update fretgone.settlement_case set data=data-'analysis'-'draft', version=version+1
          where id=${caseId} and version=${record.version} returning version`;
        if (row) await insertEvidence(tx, caseId, files);
        return row;
      });
      return updated
        ? json(updated)
        : bad("The case changed. Refresh and try again.", 409);
    }
    const body = await readBoundedJson(request, 32_000);
    const parsed = command.safeParse(body.value);
    if (!parsed.success) return bad("Invalid case update.");
    const input = parsed.data;
    if (input.version !== record.version)
      return bad("The case changed. Refresh and try again.", 409);
    if (data.paidAt) return bad("This case is closed.", 409);
    const done = async (next: CaseData, extra = {}) => {
      const version = await save(next);
      return version
        ? json({ version, ...extra })
        : bad("The case changed. Refresh and try again.", 409);
    };
    const recordDelivery = async (
      pending: NonNullable<CaseData["pendingMail"]>,
      delivery: GmailSendResult
    ) => {
      const event = {
        id: delivery.gmailMessageId,
        subject: pending.draft.subject,
        body: pending.draft.text,
        at: new Date().toISOString(),
      };
      const [updated] = await sql`update fretgone.settlement_case
        set data=(data-'draft'-'pendingMail') || ${JSON.stringify({ sendState: "sent", sentOfferCode: pending.offerCode })}::text::jsonb
          || jsonb_build_object('sentMail', coalesce(data->'sentMail', '[]'::jsonb) || ${JSON.stringify([event])}::text::jsonb),
          gmail_thread_id=${delivery.gmailThreadId},version=version+1
        where id=${caseId} and data->'pendingMail'->>'messageId'=${pending.messageId}
        returning version`;
      return updated
        ? json(updated)
        : bad("The case changed. Refresh and check delivery.", 409);
    };
    switch (input.action) {
      case "message":
        if (!input.text || (data.ownerNotes || []).length >= 100)
          return bad("Add a short case update.");
        return await done({
          ...data,
          analysis: undefined,
          draft: undefined,
          ownerNotes: [
            ...(data.ownerNotes || []),
            {
              id: randomUUID(),
              text: input.text,
              at: new Date().toISOString(),
            },
          ],
        });
      case "hoa_email": {
        if (
          record.gmail_thread_id ||
          data.sendState ||
          data.sendingAgreement ||
          !email.safeParse(input.text).success ||
          input.text?.toLowerCase() === record.owner_email
        )
          return bad(
            "Enter a different HOA email before starting the conversation."
          );
        const [updated] =
          await sql`update fretgone.settlement_case set hoa_email=${input.text!.toLowerCase()}, data=data-'draft',version=version+1 where id=${caseId} and version=${record.version} returning version`;
        return updated
          ? json(updated)
          : bad("The case changed. Refresh and try again.", 409);
      }
      case "request_analysis": {
        const rows = await sql<
          (Omit<Evidence, "bytes"> & { original: Buffer })[]
        >`select id,name,type,original from fretgone.settlement_evidence where case_id=${caseId} order by created_at desc,id desc limit 12`;
        const evidence = await extractSettlementEvidence(
          rows.map((row) => ({ ...row, bytes: row.original }))
        );
        const { sources, researchLeads } = await researchSettlement(
          record.state,
          record.summary
        );
        const analysis = await analyzeSettlement({
          state: record.state,
          ownerStatement: record.summary,
          evidence,
          sources,
          submissions: [
            ...mail
              .slice(-20)
              .map((row) => ({
                id: row.gmail_message_id,
                party: row.party,
                text: row.body.slice(0, 8000),
                at: row.received_at.toISOString(),
              })),
            ...(data.ownerNotes || [])
              .slice(-10)
              .map((note) => ({
                id: note.id,
                party: "owner" as const,
                text: note.text,
                at: note.at,
              })),
          ],
        });
        return await done(
          { ...data, analysis, researchLeads, draft: undefined },
          { analysis }
        );
      }
      case "request_verification": {
        if (data.ownerVerified) return json({ version: record.version });
        if (data.verifyAt && Date.now() - Date.parse(data.verifyAt) < 180_000)
          return bad("Wait three minutes before requesting another code.", 429);
        const code = randomBytes(8).toString("hex");
        const version = await save({
          ...data,
          verifyHash: digest(code),
          verifyAt: new Date().toISOString(),
        });
        if (!version)
          return bad("The case changed. Refresh and try again.", 409);
        try {
          await sendGmailMessage({
            to: [record.owner_email],
            subject: "Verify your FretGone settlement case",
            text: `Enter this code on your case page: ${code}\nIt expires in 20 minutes.`,
          });
        } catch (error) {
          if (error instanceof GmailSendError && error.outcome === "rejected") {
            await sql`update fretgone.settlement_case set data=data-'verifyHash'-'verifyAt',version=version+1
              where id=${caseId} and data->>'verifyHash'=${digest(code)}`;
            return bad("We couldn’t send the verification email. You can request another code.", 502);
          }
          return bad("We couldn’t confirm delivery. Check your inbox before requesting another code.", 502);
        }
        return json({ version });
      }
      case "verify_owner":
        if (
          !input.text ||
          !data.verifyAt ||
          Date.now() - Date.parse(data.verifyAt) > 20 * 60_000 ||
          digest(input.text.toLowerCase()) !== data.verifyHash
        )
          return bad("Enter the current verification code.");
        return await done({
          ...data,
          ownerVerified: true,
          verifyHash: undefined,
          verifyAt: undefined,
        });
      case "offer": {
        if (
          data.envelopeId ||
          data.sendingAgreement ||
          data.sendState === "sending" ||
          data.sendState === "unknown"
        )
          return bad(
            "Resolve the current send or signature request before changing the offer.",
            409
          );
        if (
          !input.text ||
          !/^\d{1,7}(?:\.\d{1,2})?$/.test(input.text) ||
          !input.scope ||
          !input.paymentDue ||
          !input.repairResponsibility ||
          input.paymentDue < new Date().toISOString().slice(0, 10)
        )
          return bad(
            "Enter a proposed amount, scope, payment date and repair responsibilities."
          );
        const cents = Math.round(Number(input.text) * 100);
        return await done({
          ...data,
          offer: {
            cents,
            scope: input.scope,
            paymentDue: input.paymentDue,
            repairResponsibility: input.repairResponsibility,
            code: randomBytes(8).toString("hex").toUpperCase(),
          },
          draft: undefined,
          agreement: undefined,
          lastSigningIssue: undefined,
        });
      }
      case "draft_email": {
        if (!record.hoa_email || !data.analysis?.hoaDraft || !data.offer)
          return bad(
            "Add the HOA email, obtain an evidence-based analysis, and confirm an offer first."
          );
        const { offer } = data;
        const replyParent = mail.findLast(
          (item) => item.party === "hoa" && item.rfc_message_id
        );
        if (record.gmail_thread_id && !replyParent)
          return bad("Wait for the HOA's reply before preparing another proposal.");
        const generated =
          typeof data.analysis.hoaDraft === "string"
            ? data.analysis.hoaDraft
            : "";
        const supportedCosts = data.analysis.proposal?.totalSupportedCents;
        const share = supportedCosts && supportedCosts > 0 && offer.cents <= supportedCosts
          ? `\nThe proposed payment is ${new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 }).format(offer.cents / supportedCosts)} of the ${dollars(supportedCosts)} in costs supported by the analysis.`
          : "";
        const text = `Dear HOA Board,\n\n${generated}\n\nHomeowner's proposed settlement: ${dollars(offer.cents)} payable by ${offer.paymentDue}.${share}\nScope: ${offer.scope}\nRepair responsibility: ${offer.repairResponsibility}\n\nPlease respond within 14 days, or let us know when you can respond. If the terms work for the HOA, an authorized representative may reply with ACCEPT ${offer.code} on the first line so we can prepare the written agreement for signature. You can also reply with questions or a counteroffer.\n\nFretGone`;
        const draft = {
          to: record.hoa_email,
          subject:
            replyParent?.subject ?? "HOA property damage settlement proposal",
          text,
          version: record.version + 1,
        };
        return await done({ ...data, draft }, { draft });
      }
      case "send_email": {
        const { draft } = data;
        if (!data.ownerVerified)
          return bad("Verify your email before sending.");
        if (
          !draft ||
          !data.offer ||
          draft.version !== record.version ||
          draft.to !== record.hoa_email ||
          data.sendState === "sending" ||
          data.sendState === "unknown" ||
          data.agreement
        )
          return bad("Prepare and review a current draft before sending.");
        const latest = mail.findLast(
          (item) => item.party === "hoa" && item.rfc_message_id
        );
        const reply =
          record.gmail_thread_id && latest?.rfc_message_id
            ? {
                threadId: record.gmail_thread_id,
                messageId: latest.rfc_message_id,
              }
            : undefined;
        if (record.gmail_thread_id && !reply)
          return bad(
            "Wait for the HOA's reply before sending another proposal."
          );
        const pending = {
          messageId: `<settlement.${randomUUID()}@fretgone.com>`,
          draft,
          offerCode: data.offer.code,
        };
        const version = await save({
          ...data,
          sendState: "sending",
          pendingMail: pending,
        });
        if (!version)
          return bad("The case changed. Refresh and try again.", 409);
        let delivery: GmailSendResult;
        try {
          delivery = await sendGmailMessage({
            to: [draft.to],
            subject: draft.subject,
            text: draft.text,
            messageId: pending.messageId,
            reply,
          });
        } catch (error) {
          const uncertain =
            !(error instanceof GmailSendError) || error.outcome === "unknown";
          const cleared = uncertain
            ? ["draft"]
            : ["draft", "pendingMail", "sendState"];
          const patch = uncertain ? { sendState: "unknown" } : {};
          await sql`update fretgone.settlement_case set data=(data-${sql.array(cleared)}::text[]) || ${JSON.stringify(patch)}::text::jsonb,
            version=version+1 where id=${caseId} and data->'pendingMail'->>'messageId'=${pending.messageId}`;
          return bad(
            uncertain
              ? "We couldn’t confirm whether Gmail sent the email. Check its status before retrying."
              : (error as Error).message,
            502
          );
        }
        return await recordDelivery(pending, delivery);
      }
      case "check_email_delivery": {
        if (!data.ownerVerified || !data.pendingMail)
          return bad("There is no pending email to check.");
        const delivery = await findSentGmailMessage(data.pendingMail.messageId);
        if (
          !delivery ||
          (record.gmail_thread_id &&
            delivery.gmailThreadId !== record.gmail_thread_id)
        ) {
          return bad(
            "The email hasn’t been confirmed in Gmail Sent. Check again later or contact FretGone.",
            409
          );
        }
        return await recordDelivery(data.pendingMail, delivery);
      }
      case "agreement": {
        const offer = data.offer;
        if (!accepted || !offer || !record.hoa_email || data.agreement)
          return bad("The HOA must confirm the current offer first.");
        if (offer.paymentDue < new Date().toISOString().slice(0, 10))
          return bad("The payment date has passed. Send a revised offer with a new date first.");
        const agreement = `HOA property damage settlement\n\nHomeowner: ${record.owner_email}\nAssociation representative: ${record.hoa_email}\nProperty jurisdiction: ${record.state}\n\nCovered dispute: ${offer.scope}\nPayment: the HOA will pay the homeowner ${dollars(offer.cents)} by ${offer.paymentDue}.\nRepair responsibilities: ${offer.repairResponsibility}\n\nThis agreement covers the dispute described above. Both parties retain their rights concerning unrelated matters. An HOA signer confirms authority to sign for the association. This agreement takes effect once both parties sign.`;
        return await done({ ...data, agreement }, { agreement });
      }
      case "send_agreement": {
        if (
          !data.ownerVerified ||
          !accepted ||
          !data.offer ||
          !data.agreement ||
          data.envelopeId ||
          data.sendingAgreement
        )
          return bad("Review the agreed terms before requesting signatures.");
        if (data.offer.paymentDue < new Date().toISOString().slice(0, 10))
          return bad("The payment date has passed. Send a revised offer with a new date first.");
        if (!signingConfigured())
          return bad("Electronic signing is temporarily unavailable.", 503);
        const signingTransaction = randomUUID();
        const version = await save({
          ...data,
          sendingAgreement: true,
          signingTransaction,
        });
        if (!version)
          return bad("The case changed. Refresh and try again.", 409);
        let envelopeId: string;
        try {
          envelopeId = await requestSignatures(record, signingTransaction);
        } catch (error) {
          if (
            !(error instanceof SigningRequestError) ||
            error.outcome === "unknown"
          ) {
            return bad(
              "Signing delivery is unconfirmed. Check signatures before retrying.",
              502
            );
          }
          await sql`update fretgone.settlement_case set data=data-'sendingAgreement'-'signingTransaction',version=version+1
            where id=${caseId} and data->>'signingTransaction'=${signingTransaction}`;
          return bad(error.message, 502);
        }
        const [updated] =
          await sql`update fretgone.settlement_case set data=(data-'sendingAgreement') || ${sql.json({ envelopeId })},version=version+1 where id=${caseId} returning version`;
        return json(updated);
      }
      case "check_signatures": {
        const envelopeId =
          data.envelopeId ||
          (data.sendingAgreement
            ? await recoverEnvelope(data.signingTransaction || caseId)
            : undefined);
        if (!envelopeId)
          return bad(
            data.sendingAgreement
              ? "Signing request could not be confirmed. Contact FretGone before retrying."
              : "The agreement has not been sent for signature."
          );
        if (data.signedAt) return json({ version: record.version });
        const result = await signatureStatus(envelopeId, record);
        if (result === "completed")
          return await done({
            ...data,
            envelopeId,
            sendingAgreement: undefined,
            signedAt: new Date().toISOString(),
          });
        if (result === "declined" || result === "voided") {
          return await done({
            ...data,
            envelopeId: undefined,
            agreement: undefined,
            sendingAgreement: undefined,
            signingTransaction: undefined,
            sentOfferCode: undefined,
            lastSigningIssue: result,
            priorEnvelopes: [
              ...(data.priorEnvelopes || []),
              {
                id: envelopeId,
                status: result,
                at: new Date().toISOString(),
                agreement: data.agreement,
              },
            ],
          });
        }
        if (!data.envelopeId)
          return await done({
            ...data,
            envelopeId,
            sendingAgreement: undefined,
          });
        return json({ version: record.version, status: "awaiting_signatures" });
      }
      case "payment_received":
        if (!data.signedAt || !data.ownerVerified)
          return bad("Both signatures are required before recording payment.");
        return await done({ ...data, paidAt: new Date().toISOString() });
    }
  } finally {
    await sql.end();
  }
}

async function route(request: Request, context: Context, write: boolean) {
  try {
    return await handle(request, context, write);
  } catch (error) {
    if (error instanceof RangeError) return bad(error.message, 400);
    return bad("This case action is temporarily unavailable.", 503);
  }
}
export const GET = (request: Request, context: Context) =>
  route(request, context, false);
export const POST = (request: Request, context: Context) =>
  route(request, context, true);
