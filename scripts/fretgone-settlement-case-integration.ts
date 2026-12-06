import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import postgres from "postgres";
import { POST as createCase } from "../app/api/fretgone/settlement/route";
import {
  GET,
  POST as updateCase,
} from "../app/api/fretgone/settlement/[caseId]/route";

const testHost = "ep-crimson-night-ahbztnzi.c-3.us-east-1.aws.neon.tech";

async function main() {
  const dbUrl = process.env.POSTGRES_URL;
  if (!dbUrl || new URL(dbUrl).hostname !== testHost) {
    throw new Error(
      "Run only against the designated isolated Neon migration test branch."
    );
  }
  const { storeSettlementMail } = await import(
    "../workers/gmail/settlement.mjs"
  );
  const sql = postgres(dbUrl, { max: 1 });
  const cases: string[] = [];
  const original = Buffer.from("%PDF-1.4\n% Synthetic original invoice\n");
  try {
    await sql.unsafe(
      await readFile("lib/db/migrations/manual/fretgone-settlement.sql", "utf8")
    );
    const intakeUrl = "http://localhost/api/fretgone/settlement";
    const create = async (withFile: boolean) => {
      const form = new FormData();
      form.set("email", "owner@example.invalid");
      form.set("hoaEmail", "board@example.invalid");
      form.set("state", "WA");
      form.set("summary", "Synthetic balcony damage and repair estimate.");
      if (withFile)
        form.append("files", new File([original], "Repair quote.pdf"));
      const fixtureIp = `fixture-${randomUUID()}`;
      try {
        const response = await createCase(
          new Request(intakeUrl, {
            method: "POST",
            body: form,
            headers: { "x-forwarded-for": fixtureIp },
          })
        );
        assert.equal(response.status, 201, await response.clone().text());
        const result = (await response.json()) as {
          caseId: string;
          accessToken: string;
        };
        cases.push(result.caseId);
        return result;
      } finally {
        const { digest } = await import("../lib/fretgone/settlement/store");
        await sql`delete from fretgone.settlement_intake_rate where bucket=${digest(`${fixtureIp}:${new Date().toISOString().slice(0, 10)}`)}`;
      }
    };
    const owner = await create(true);
    const other = await create(false);
    const context = { params: Promise.resolve({ caseId: owner.caseId }) };
    const caseUrl = `${intakeUrl}/${owner.caseId}`;
    const headers = { authorization: `Bearer ${owner.accessToken}` };
    const response = await GET(new Request(caseUrl, { headers }), context);
    assert.equal(response.status, 200);
    const record = await response.json();
    const fileUrl = `${caseUrl}?evidence=${record.evidence[0].id}`;
    const file = await GET(new Request(fileUrl, { headers }), context);
    assert.equal(file.status, 200);
    assert.match(file.headers.get("content-disposition") || "", /^attachment;/);
    assert.deepEqual(Buffer.from(await file.arrayBuffer()), original);
    const foreignContext = {
      params: Promise.resolve({ caseId: other.caseId }),
    };
    // Missing OAuth credentials force a definite failure before any email is sent.
    delete process.env.GOOGLE_GMAIL_REFRESH_TOKEN;
    const verificationUrl = `${intakeUrl}/${other.caseId}`;
    const verificationHeaders = {
      authorization: `Bearer ${other.accessToken}`,
      "content-type": "application/json",
    };
    for (let attempt = 0; attempt < 2; attempt++) {
      const current = await GET(new Request(verificationUrl, {
        headers: verificationHeaders,
      }), foreignContext);
      const { version } = await current.json();
      const rejected = await updateCase(new Request(verificationUrl, {
        method: "POST",
        headers: verificationHeaders,
        body: JSON.stringify({ action: "request_verification", version }),
      }), foreignContext);
      assert.equal(rejected.status, 502, await rejected.clone().text());
      assert.match(await rejected.text(), /request another code/);
    }
    const foreign = await GET(
      new Request(
        `${intakeUrl}/${other.caseId}?evidence=${record.evidence[0].id}`,
        {
          headers: { authorization: `Bearer ${other.accessToken}` },
        }
      ),
      foreignContext
    );
    assert.equal(foreign.status, 404);
    const signedUrl = `${caseUrl}?document=signed`;
    assert.equal(
      (await GET(new Request(signedUrl, { headers }), context)).status,
      404
    );

    const offerCode = "FIXTURE";
    const pendingMessageId = "<pending-fixture@example.invalid>";
    const data = {
      ownerVerified: true,
      offer: {
        cents: 60000,
        scope: "Reported balcony repairs",
        paymentDue: "2099-01-01",
        repairResponsibility: "HOA arranges repairs",
        code: offerCode,
      },
    };
    const threadId = randomUUID();
    await sql`update fretgone.settlement_case
      set data=${sql.json({ ...data,
        pendingMail: { messageId: pendingMessageId },
        analysis: { hoaDraft: "Stale analysis fixture" },
        draft: { text: "Stale email draft fixture" },
        researchLeads: [{ id: "stale-lead" }],
        researchStatus: "matches",
      })},
        gmail_thread_id=${randomUUID()} where id=${owner.caseId}`;
    const inboundId = randomUUID();
    const boardAttachment = Buffer.from("%PDF-1.4\n% Board repair records\n");
    let attachmentFetches = 0;
    const ingest = (sender: string) =>
      sql.begin(async (tx) =>
        storeSettlementMail(tx, {
          message: {
            id: inboundId,
            threadId,
            internalDate: String(Date.now()),
            payload: {
              parts: [
                {
                  filename: "HOA repair records.pdf",
                  mimeType: "application/pdf",
                  body: {
                    attachmentId: "board-file",
                    size: boardAttachment.length,
                  },
                },
              ],
            },
          },
          headers: new Map([
            ["from", sender],
            ["to", "contact@fretgone.com"],
            ["subject", "HOA reply"],
            ["message-id", "<fixture@example.invalid>"],
            ["in-reply-to", pendingMessageId],
          ]),
          body: `ACCEPT ${offerCode}`,
          mailbox: "contact@fretgone.com",
          api: async (path: string) => {
            assert.equal(path, `/messages/${inboundId}/attachments/board-file`);
            attachmentFetches++;
            return { data: boardAttachment.toString("base64url") };
          },
        })
      );
    assert.equal(await ingest("stranger@example.invalid"), false);
    assert.equal(await ingest("board@example.invalid"), false);
    await sql`update fretgone.settlement_case set gmail_thread_id=null where id=${owner.caseId}`;
    assert.equal(await ingest("board@example.invalid"), true);
    const beforeReceipt = await (
      await GET(new Request(caseUrl, { headers }), context)
    ).json();
    assert.equal(beforeReceipt.status, "gathering_evidence");
    assert.equal(beforeReceipt.emailDeliveryPending, true);
    assert.equal(beforeReceipt.analysis, undefined);
    assert.equal(beforeReceipt.draft, undefined);
    const [research] = await sql`select data->>'researchStatus' as status, data->'researchLeads' as leads from fretgone.settlement_case where id=${owner.caseId}`;
    assert.equal(research.status, null);
    assert.equal(research.leads, null);
    await sql`update fretgone.settlement_case set data=${sql.json({ ...data, sentOfferCode: offerCode })},gmail_thread_id=${threadId} where id=${owner.caseId}`;
    assert.equal(await ingest("board@example.invalid"), true);
    assert.equal(attachmentFetches, 1);
    const afterReply = await (
      await GET(new Request(caseUrl, { headers }), context)
    ).json();
    assert.equal(afterReply.status, "agreement_ready");
    assert.equal(afterReply.version, 2);
    assert.equal(
      afterReply.events.filter(
        (event: { type: string }) => event.type === "HOA email"
      ).length,
      1
    );
    const secondId = afterReply.evidence.find(
      (item: { name: string }) => item.name === "HOA repair records.pdf"
    ).id;
    const secondFile = await GET(
      new Request(`${caseUrl}?evidence=${secondId}`, { headers }),
      context
    );
    assert.deepEqual(
      Buffer.from(await secondFile.arrayBuffer()),
      boardAttachment
    );
    const action = async (name: string, version: number, fields = {}) =>
      updateCase(
        new Request(caseUrl, {
          method: "POST",
          headers: { ...headers, "content-type": "application/json" },
          body: JSON.stringify({ action: name, version, ...fields }),
        }),
        context
      );
    const revised = await action("offer", afterReply.version, {
      text: "550",
      scope: "Reported balcony repairs",
      paymentDue: "2099-01-01",
      repairResponsibility: "HOA arranges repairs",
    });
    assert.equal(revised.status, 200, await revised.clone().text());
    const { version: revisedVersion } = await revised.json();
    const comparator = "Amounts in other cases (for reference)\n- In a separate dispute, the court awarded $33,800.";
    await sql`update fretgone.settlement_case set data = data || ${sql.json({ analysis: { hoaDraft: comparator, proposal: { totalSupportedCents: 110000 } } })} where id=${owner.caseId}`;
    const draftResponse = await action("draft_email", revisedVersion);
    assert.equal(draftResponse.status, 200, await draftResponse.clone().text());
    const { draft } = await draftResponse.json();
    assert.equal(draft.subject, "HOA reply");
    assert.match(draft.text, /^Dear HOA Board,\n\nHomeowner's proposed settlement for this claim: \$550\.00/);
    assert.match(draft.text, /50% of the \$1,100\.00/);
    assert.ok(draft.text.includes(comparator));
    assert.ok(draft.text.indexOf("$550.00") < draft.text.indexOf("$33,800"));
    const preview = await GET(new Request(caseUrl, { headers }), context);
    assert.equal(preview.status, 200);
    assert.deepEqual((await preview.json()).draft, draft);
    assert.equal((await action("agreement", draft.version)).status, 400);
    await sql`update fretgone.settlement_case set data=${sql.json({ ...data, sentOfferCode: offerCode })},version=${afterReply.version} where id=${owner.caseId}`;
    assert.equal(
      (await action("payment_received", afterReply.version)).status,
      400
    );
    assert.equal((await action("agreement", 1)).status, 409);
    await sql`update fretgone.settlement_case set data=jsonb_set(data,'{offer,paymentDue}','"2000-01-01"'::jsonb) where id=${owner.caseId}`;
    const expired = await action("agreement", afterReply.version);
    assert.equal(expired.status, 400);
    assert.match(await expired.text(), /payment date has passed/);
    const expiredCase = await (await GET(new Request(caseUrl, { headers }), context)).json();
    assert.equal(expiredCase.status, "negotiating");
    assert.equal(expiredCase.proposalExpired, true);
    await sql`update fretgone.settlement_case set data=jsonb_set(data,'{offer,paymentDue}',to_jsonb(${data.offer.paymentDue}::text)) where id=${owner.caseId}`;
    const prepared = await action("agreement", afterReply.version);
    assert.equal(prepared.status, 200, await prepared.clone().text());
    const agreement = await prepared.json();
    assert.match(agreement.agreement, /\$600\.00/);
    const [stored] =
      await sql`select jsonb_typeof(data) as data_type, data->>'agreement' as agreement
      from fretgone.settlement_case where id=${owner.caseId}`;
    assert.equal(stored.data_type, "object");
    assert.equal(stored.agreement, agreement.agreement);

    assert.equal(await sql.begin((tx) => storeSettlementMail(tx, {
      message: { id: randomUUID(), threadId, payload: {} },
      headers: new Map([
        ["from", "board@example.invalid"],
        ["subject", "Signed agreement follow-up"],
      ]),
      body: "We have signed the agreement.",
      mailbox: "contact@fretgone.com",
      api: async () => { throw new Error("No attachments expected"); },
    })), true);
    const afterSigningReply = await (await GET(new Request(caseUrl, { headers }), context)).json();
    assert.equal(afterSigningReply.status, "awaiting_signatures");
    assert.equal(afterSigningReply.agreement, agreement.agreement);

    const unsigned = await GET(
      new Request(`${caseUrl}?document=agreement`, { headers }), context
    );
    assert.equal(unsigned.status, 200);
    assert.equal(unsigned.headers.get("content-type"), "application/pdf");
    const returnedPdf = Buffer.from(await unsigned.arrayBuffer());
    assert.equal(returnedPdf.subarray(0, 5).toString(), "%PDF-");
    const uploadAgreement = (
      confirmed: boolean,
      version = afterSigningReply.version,
      bytes = returnedPdf,
    ) => {
      const form = new FormData();
      form.set("action", "upload_signed_agreement");
      form.set("version", String(version));
      if (confirmed) form.set("bothSigned", "yes");
      form.set("files", new File([bytes], "fixture-signed.pdf", {type: "application/pdf"}));
      return updateCase(new Request(caseUrl, { method: "POST", headers, body: form }), context);
    };
    assert.equal((await uploadAgreement(false)).status, 400);
    assert.equal((await uploadAgreement(true, 1)).status, 409);
    const corrupt = await uploadAgreement(true, afterSigningReply.version, returnedPdf.subarray(0, 12));
    assert.equal(corrupt.status, 400);
    assert.match(await corrupt.text(), /readable copy/);
    const afterRejectedUpload = await (await GET(new Request(caseUrl, { headers }), context)).json();
    assert.equal(afterRejectedUpload.status, "awaiting_signatures");
    assert.equal(afterRejectedUpload.version, afterSigningReply.version);
    assert.equal((await action("payment_received", afterSigningReply.version)).status, 400);
    const signed = await uploadAgreement(true);
    assert.equal(signed.status, 200, await signed.clone().text());
    const pdf = await GET(new Request(signedUrl, { headers }), context);
    assert.equal(pdf.status, 200);
    assert.deepEqual(Buffer.from(await pdf.arrayBuffer()), returnedPdf);
    const afterUpload = await (await GET(new Request(caseUrl, { headers }), context)).json();
    assert.equal(afterUpload.status, "awaiting_payment");
    assert.ok(afterUpload.events.some((event: {type: string}) => event.type === "Signed agreement uploaded"));
    assert.equal((await uploadAgreement(true, afterUpload.version)).status, 409);
    assert.equal((await action("payment_received", afterUpload.version)).status, 200);

    const closed = await (
      await GET(new Request(caseUrl, { headers }), context)
    ).json();
    assert.equal(closed.status, "closed");
    const { forwardAddress } = await (
      await GET(new Request(verificationUrl, { headers: verificationHeaders }), foreignContext)
    ).json();
    const forwardedId = randomUUID();
    assert.equal(await sql.begin(async (tx) => storeSettlementMail(tx, {
      message: { id: forwardedId, threadId, payload: {} },
      headers: new Map([["from", "owner@example.invalid"], ["to", forwardAddress]]),
      body: "Synthetic evidence addressed to the second case.",
      mailbox: "contact@fretgone.com",
      api: async () => { throw new Error("No external attachment expected"); },
    })), true);
    const [forwarded] = await sql`select case_id from fretgone.settlement_mail where gmail_message_id=${forwardedId}`;
    assert.equal(forwarded?.case_id, other.caseId);
    console.log(
      "Settlement case integration passed against isolated Neon: cross-case forwarding, evidence access, HOA acceptance, agreement PDF generation, signed-file upload, and payment closure."
    );
  } finally {
    for (const id of cases) {
      await sql`delete from fretgone.settlement_mail where case_id=${id}`;
      await sql`delete from fretgone.settlement_evidence where case_id=${id}`;
      await sql`delete from fretgone.settlement_case where id=${id}`;
    }
    await sql.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
