import assert from "node:assert/strict";
import {
  composeGmailMessage,
  findSentGmailMessage,
  sendGmailMessage,
} from "../lib/fretgone/gmail-send";
import {
  requestSignatures,
  recoverEnvelope,
  signatureStatus,
  SigningRequestError,
  signingConfigured,
  verifySigningAccount,
} from "../lib/fretgone/settlement/signing";
import type { CaseRecord } from "../lib/fretgone/settlement/store";

async function main() {
  const messageId = "<settlement.test@example.invalid>";
  const out = composeGmailMessage({
    to: ["hoa@example.invalid"],
    subject: "Repair offer",
    text: "Sample",
    messageId,
  });
  assert.match(
    Buffer.from(out, "base64url").toString(),
    /^Message-ID: <settlement.test@example.invalid>\r$/m
  );
  const deps = {
    accessToken: async () => "synthetic",
    request: (async (request) => {
      const url = new URL(String(request));
      assert.equal(url.searchParams.get("q"), `rfc822msgid:${messageId}`);
      assert.equal(url.searchParams.get("labelIds"), "SENT");
      return Response.json({
        messages: [{ id: "gmail-message", threadId: "same-thread" }],
      });
    }) as typeof fetch,
  };
  const reply = await sendGmailMessage(
    {
      to: ["hoa@example.invalid"],
      subject: "Re: Balcony repairs",
      text: "Revised settlement proposal: $550.",
      messageId,
      reply: { threadId: "same-thread", messageId: "<hoa-reply@example.invalid>" },
    },
    {
      accessToken: deps.accessToken,
      request: async (_url, init) => {
        assert.equal(init?.method, "POST");
        const payload = JSON.parse(String(init.body));
        assert.equal(payload.threadId, "same-thread");
        const mime = Buffer.from(payload.raw, "base64url").toString();
        assert.match(mime, /^In-Reply-To: <hoa-reply@example.invalid>\r$/m);
        assert.match(mime, /^References: <hoa-reply@example.invalid>\r$/m);
        assert.match(mime, /^To: hoa@example.invalid\r$/m);
        return Response.json({ id: "revised-message", threadId: "same-thread" });
      },
    }
  );
  assert.deepEqual(reply, { gmailMessageId: "revised-message", gmailThreadId: "same-thread" });
  assert.deepEqual(await findSentGmailMessage(messageId, deps), {
    gmailMessageId: "gmail-message",
    gmailThreadId: "same-thread",
  });
  assert.equal(
    await findSentGmailMessage(messageId, {
      ...deps,
      request: async () => Response.json({}),
    }),
    null
  );
  await assert.rejects(
    findSentGmailMessage(messageId, {
      ...deps,
      request: async () => Response.json({ messages: [{}, {}] }),
    }),
    /Multiple Gmail/
  );

  process.env.FRETGONE_DOCUSIGN_HOST = "demo.docusign.net";
  process.env.FRETGONE_DOCUSIGN_ACCOUNT_ID = "synthetic";
  process.env.FRETGONE_DOCUSIGN_ACCESS_TOKEN = "synthetic";
  process.env.VERCEL_ENV = "production";
  assert.equal(signingConfigured(), false);
  delete process.env.FRETGONE_DOCUSIGN_HOST;
  assert.equal(signingConfigured(), false);
  process.env.FRETGONE_DOCUSIGN_HOST = "na3.docusign.net";
  assert.equal(signingConfigured(), true);
  process.env.VERCEL_ENV = "preview";
  process.env.FRETGONE_DOCUSIGN_HOST = "demo.docusign.net";
  assert.equal(signingConfigured(), true);
  const record = {
    id: "case",
    owner_email: "owner@example.invalid",
    hoa_email: "hoa@example.invalid",
    data: { agreement: "Repair <scope>" },
  } as CaseRecord;
  const envelopeId = "0ab61999-f81e-4fb3-a6cb-dfaf46104f59";
  const liveFetch = globalThis.fetch;
  try {
    globalThis.fetch = async (url, init) => {
      assert.equal(url, "https://account-d.docusign.com/oauth/userinfo");
      assert.equal(new Headers(init?.headers).get("Authorization"), "Bearer synthetic");
      return Response.json({ accounts: [{ account_id: "synthetic", base_uri: "https://demo.docusign.net" }] });
    };
    assert.deepEqual(await verifySigningAccount(), { sandbox: true });
    process.env.FRETGONE_DOCUSIGN_ACCOUNT_ID = "other-account";
    await assert.rejects(verifySigningAccount(), /does not match/);
    process.env.FRETGONE_DOCUSIGN_ACCOUNT_ID = "synthetic";
    globalThis.fetch = async () => new Response(null, { status: 401 });
    await assert.rejects(
      requestSignatures(record, "first"),
      (error) =>
        error instanceof SigningRequestError && error.outcome === "rejected"
    );
    globalThis.fetch = async () => new Response(null, { status: 503 });
    await assert.rejects(
      requestSignatures(record, "first"),
      (error) =>
        error instanceof SigningRequestError && error.outcome === "unknown"
    );
    globalThis.fetch = async (input, options) => {
      const url = new URL(String(input));
      if (options?.method === "POST") {
        const body = JSON.parse(String(options.body));
        assert.equal(body.transactionId, "second");
        assert.deepEqual(
          body.recipients.signers.map((item: { email: string }) => item.email),
          ["owner@example.invalid", "hoa@example.invalid"]
        );
        assert.match(
          Buffer.from(body.documents[0].documentBase64, "base64").toString(),
          /Repair &lt;scope&gt;/
        );
        return Response.json({ envelopeId });
      }
      if (url.searchParams.has("transaction_ids")) {
        assert.equal(url.searchParams.get("transaction_ids"), "second");
        return Response.json({
          envelopeTransactionStatuses: [
            { transactionId: "second", envelopeId },
          ],
        });
      }
      return Response.json({ status: "declined" });
    };
    assert.equal(await requestSignatures(record, "second"), envelopeId);
    assert.equal(await recoverEnvelope("second"), envelopeId);
    assert.equal(await signatureStatus(envelopeId, record), "declined");
    globalThis.fetch = async (input) => {
      const path = new URL(String(input)).pathname;
      if (path.endsWith(`/${envelopeId}/recipients`)) {
        return Response.json({ signers: [
          { recipientId: "1", email: record.owner_email, status: "completed" },
          { recipientId: "2", email: "different@example.invalid", status: "completed" },
        ] });
      }
      assert.ok(path.endsWith(`/${envelopeId}`));
      return Response.json({ status: "completed" });
    };
    await assert.rejects(
      signatureStatus(envelopeId, record),
      /does not match the expected signers/
    );
  } finally {
    globalThis.fetch = liveFetch;
  }
  console.log(
    "Settlement mail delivery and signature retries passed with synthetic providers."
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
