import assert from "node:assert/strict";
import {
  composeGmailMessage,
  findSentGmailMessage,
  sendGmailMessage,
} from "../lib/fretgone/gmail-send";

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

  console.log("Settlement email delivery passed with synthetic Gmail.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
