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
  const liveFetch = globalThis.fetch;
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

    const envelopeId = randomUUID();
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
      set data=${sql.json({ ...data, pendingMail: { messageId: pendingMessageId } })},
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
    await sql`update fretgone.settlement_case set data = data || ${sql.json({ analysis: { hoaDraft: "Revised from the board's repair records.", proposal: { totalSupportedCents: 110000 } } })} where id=${owner.caseId}`;
    const draftResponse = await action("draft_email", revisedVersion);
    assert.equal(draftResponse.status, 200, await draftResponse.clone().text());
    const { draft } = await draftResponse.json();
    assert.equal(draft.subject, "HOA reply");
    assert.match(draft.text, /\$550\.00/);
    assert.match(draft.text, /50% of the \$1,100\.00/);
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

    process.env.FRETGONE_DOCUSIGN_HOST = "demo.docusign.net";
    process.env.FRETGONE_DOCUSIGN_ACCOUNT_ID = "synthetic";
    process.env.FRETGONE_DOCUSIGN_ACCESS_TOKEN = "synthetic";
    globalThis.fetch = async (input, init) => {
      const url = new URL(String(input));
      assert.equal(url.hostname, "demo.docusign.net");
      if (init?.method === "POST") return Response.json({ envelopeId });
      if (url.pathname.endsWith("/documents/1"))
        return new Response(new Uint8Array(original), {
          headers: { "Content-Type": "application/pdf" },
        });
      if (url.pathname.endsWith(`/${envelopeId}/recipients`)) return Response.json({ signers: [
        { recipientId: "1", email: "owner@example.invalid", status: "completed" },
        { recipientId: "2", email: "board@example.invalid", status: "completed" },
      ] });
      assert.ok(url.pathname.endsWith(envelopeId));
      return Response.json({ status: "completed" });
    };
    const sent = await action("send_agreement", agreement.version);
    assert.equal(sent.status, 200, await sent.clone().text());
    const signed = await action(
      "check_signatures",
      (await sent.json()).version
    );
    assert.equal(signed.status, 200, await signed.clone().text());
    const pdf = await GET(new Request(signedUrl, { headers }), context);
    assert.equal(pdf.status, 200);
    assert.deepEqual(Buffer.from(await pdf.arrayBuffer()), original);
    assert.equal(
      (await action("payment_received", (await signed.json()).version)).status,
      200
    );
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
      "Settlement case integration passed against isolated Neon: cross-case forwarding, evidence access, HOA acceptance, simulated signing, agreement PDF, and payment closure."
    );
  } finally {
    globalThis.fetch = liveFetch;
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
