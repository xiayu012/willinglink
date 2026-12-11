// 跑法：pnpm exec tsx lib/fretgone/open/agent.test.ts（不调模型：用关键词兜底和假模型）
import assert from "node:assert/strict";
import { parseDirectFineSubject } from "../../../workers/gmail/fine-dispute.mjs";
import { handleRpc } from "./a2a";
import {
  agentCard,
  converse,
  decodeContext,
  encodeContext,
  guess,
  sanitize,
  type Understand,
} from "./agent";
import { handleMcp, TOOLS } from "./mcp";

const none: Understand = async () => null;

async function main() {
  // 关键词兜底：长州名优先（West Virginia 不是 Virginia，Arkansas 不是 Kansas）
  assert.equal(
    guess("I live in West Virginia and got fined").state,
    "West Virginia"
  );
  assert.equal(
    guess("our condo in Arkansas charged late fees").state,
    "Arkansas"
  );
  assert.equal(
    guess("our condo in Arkansas charged late fees").flow,
    "account-dispute"
  );
  assert.equal(guess("our condo in Arkansas charged late fees").kind, "condo");
  assert.equal(
    guess("The property manager never answers my emails, Rhode Island").flow,
    "owner-request"
  );
  assert.equal(guess("hello").flow, undefined);

  // 进门过滤：坏值丢掉，我们自己的地址不能当收件人
  assert.deepEqual(
    sanitize({
      flow: "hack",
      state: "Narnia",
      to: "contact@fretgone.com",
      problems: ["fees", "x"],
      phone: "12",
    }),
    { problems: ["fees"] }
  );
  assert.equal(
    sanitize({ state: "washington dc" }).state,
    "District of Columbia"
  );
  assert.equal(sanitize({ state: "new-york" }).state, "New York");
  assert.deepEqual(decodeContext("garbage"), {});
  assert.deepEqual(
    decodeContext(encodeContext({ flow: "fine-dispute", state: "Ohio" })),
    { flow: "fine-dispute", state: "Ohio" }
  );

  // 多轮：先说事，再补州，再补细节；每轮都把已知事实带在 contextId 里
  const r1 = await converse(
    { text: "I got fined by my HOA, what do I do?" },
    none
  );
  assert.match(r1.text, /Which state/);
  const r2 = await converse({ text: "Florida", contextId: r1.contextId }, none);
  assert.match(
    r2.text,
    /Dispute of fines — Florida HOA \[FG-FN-[a-z0-9]{10}\]/
  );
  assert.match(r2.text, /mailto:\?cc=contact%40fretgone\.com/);
  assert.match(r2.text, /Tell me .*association name/);
  const fake: Understand = async () => ({
    hoaName: "Palm Grove HOA",
    fines: ["$150 on 2026-11-28 for a basketball hoop"],
    to: "board@palmgrove.example",
  });
  const r3 = await converse(
    {
      text: "It's Palm Grove HOA, $150 fine on Nov 28 for my hoop, board@palmgrove.example",
      contextId: r2.contextId,
    },
    fake
  );
  const d3 = r3.data.draft as { subject: string; body: string; to: string };
  assert.equal(d3.to, "board@palmgrove.example");
  assert.ok(
    d3.body.includes("Palm Grove HOA") && d3.body.includes("$150 on 2026-11-28")
  );
  assert.deepEqual(parseDirectFineSubject(d3.subject), {
    state: "Florida",
    kind: "hoa",
  });
  // 没有州法的情况（只出说明，不出信）
  const noLaw = await converse(
    { data: { flow: "fine-dispute", state: "Georgia" } },
    none
  );
  assert.ok(noLaw.text.length > 0);

  // 只问人话、啥都没说：给出三条线
  const r0 = await converse({ text: "hi" }, none);
  assert.match(r0.text, /1\. Dispute a fine/);

  // A2A v1.0
  const v1 = await handleRpc(
    {
      jsonrpc: "2.0",
      id: 1,
      method: "SendMessage",
      params: {
        message: {
          messageId: "m1",
          role: "ROLE_USER",
          parts: [{ text: "My Texas HOA fined me $250 for trash cans" }],
        },
      },
    },
    "1.0",
    none
  );
  const m1 = (
    v1.reply as {
      result: {
        message: {
          role: string;
          parts: { text?: string; data?: unknown }[];
          contextId: string;
        };
      };
    }
  ).result.message;
  assert.equal(m1.role, "ROLE_AGENT");
  assert.match(m1.parts[0].text ?? "", /Dispute of fines — Texas HOA/);
  assert.ok(m1.parts[1].data && m1.contextId.startsWith("fg1."));
  // A2A v0.3：结构化数据部件
  const v03 = await handleRpc(
    {
      jsonrpc: "2.0",
      id: "a",
      method: "message/send",
      params: {
        message: {
          kind: "message",
          messageId: "m2",
          role: "user",
          parts: [
            {
              kind: "data",
              data: {
                flow: "owner-request",
                state: "Rhode Island",
                request: "Fix the gate by Friday",
              },
            },
          ],
        },
      },
    },
    null,
    none
  );
  const m2 = (
    v03.reply as {
      result: {
        kind: string;
        role: string;
        parts: { kind: string; text?: string }[];
      };
    }
  ).result;
  assert.equal(m2.kind, "message");
  assert.equal(m2.role, "agent");
  assert.match(m2.parts[0].text ?? "", /Owner request — Rhode Island \[FG-FU-/);
  assert.equal(
    (
      (
        await handleRpc(
          { jsonrpc: "2.0", id: 2, method: "GetTask", params: {} },
          "1.0"
        )
      ).reply as { error: { code: number } }
    ).error.code,
    -32001
  );
  assert.equal(
    (
      (await handleRpc({ jsonrpc: "2.0", id: 3, method: "nope" }, null))
        .reply as { error: { code: number } }
    ).error.code,
    -32601
  );

  const card = agentCard();
  assert.equal(card.supportedInterfaces[0].protocolBinding, "JSONRPC");
  assert.equal(card.skills.length, 3);

  // MCP
  const init = (await handleMcp({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: { protocolVersion: "2025-06-18" },
  })) as { result: { protocolVersion: string } };
  assert.equal(init.result.protocolVersion, "2025-06-18");
  assert.equal(
    await handleMcp({ jsonrpc: "2.0", method: "notifications/initialized" }),
    null
  );
  const list = (await handleMcp({
    jsonrpc: "2.0",
    id: 2,
    method: "tools/list",
  })) as { result: { tools: { name: string }[] } };
  assert.deepEqual(
    list.result.tools.map((t) => t.name),
    TOOLS.map((t) => t.name)
  );
  const call = (await handleMcp({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: {
      name: "draft_hoa_letter",
      arguments: {
        flow: "account-dispute",
        state: "Texas",
        problems: ["fees", "collection"],
        hoa: "Oak Ridge",
      },
    },
  })) as {
    result: {
      content: { text: string }[];
      structuredContent: { subject: string; extra?: unknown };
      isError: boolean;
    };
  };
  assert.equal(call.result.isError, false);
  assert.match(
    call.result.structuredContent.subject,
    /^Account dispute — Texas HOA \[FG-AC-/
  );
  assert.ok(call.result.structuredContent.extra, "collection letter included");
  const ask = (await handleMcp(
    {
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: { name: "ask_fretgone", arguments: { message: "fined in Ohio" } },
    },
    none
  )) as {
    result: { content: { text: string }[] };
  };
  assert.match(ask.result.content[0].text, /context: fg1\./);
  const bad = (await handleMcp({
    jsonrpc: "2.0",
    id: 5,
    method: "tools/call",
    params: {
      name: "draft_hoa_letter",
      arguments: { flow: "x", state: "Ohio" },
    },
  })) as { result: { isError: boolean } };
  assert.equal(bad.result.isError, true);

  console.log("agent ok: converse, A2A v1.0 + v0.3, MCP");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
