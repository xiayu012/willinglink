// 跑法：pnpm exec tsx lib/fretgone/open/guides.test.ts
// 关键是"公开页面写出来的信，收信程序一定认得"：每个流程 × 每个州 × HOA/condo 都对一遍主题和正文。
import assert from "node:assert/strict";
import { parseDirectAccountSubject } from "../../../workers/gmail/account-dispute.mjs";
import {
  parseDirectFineLetter,
  parseDirectFineSubject,
} from "../../../workers/gmail/fine-dispute.mjs";
import {
  directState,
  isDirectOpening,
  parseDirectBody,
} from "../../../workers/gmail/follow-up.mjs";
import {
  agentName,
  buildDraft,
  FLOW_IDS,
  FLOWS,
  inputFromParams,
  MAILBOX,
  stateFromSlug,
  stateSlug,
} from "./guides";
import { draftMarkdown, flowMarkdown, llmsFullTxt, llmsTxt } from "./markdown";
import { openApi } from "./openapi";

let pages = 0;
for (const flow of FLOW_IDS) {
  assert.ok(flowMarkdown(flow).includes("District of Columbia"));
  assert.equal(FLOWS[flow].states.length, 51, flow);
  for (const state of FLOWS[flow].states) {
    assert.equal(stateFromSlug(flow, stateSlug(state)), state);
    for (const kind of ["hoa", "condo"] as const) {
      const d = buildDraft({
        flow,
        state,
        kind,
        to: "board@example.com",
        hoaName: "Maple Court HOA",
        name: "Pat Lee",
        home: "12 Maple Ct, Unit 4",
        fines: ["$300 on 2026-11-02 for smoking"],
        problems: ["fees"],
        details: "$45 late fee on 2026-10-15",
        request: "Fix the parking lot lights by Dec 20",
        phone: "(401) 555-0100",
      });
      pages++;
      const md = draftMarkdown(d);
      if (!d.ok) {
        assert.equal(
          flow,
          "fine-dispute",
          `${flow} ${state} only fine-dispute has no-law states`
        );
        assert.match(d.note, /no law/);
        assert.ok(md.includes(d.note));
        continue;
      }
      assert.equal(d.cc, MAILBOX);
      assert.match(d.reference, /^[a-z0-9]{10}$/);
      assert.ok(
        d.links.mailto.startsWith(
          "mailto:board%40example.com?cc=contact%40fretgone.com&subject="
        ),
        d.links.mailto
      );
      assert.ok(md.includes(d.body) && md.includes(d.subject));
      assert.ok(
        !/\[HOA name\]|\[Your name\]/.test(d.body),
        `${flow} ${state}: filled letter still has placeholders`
      );
      if (flow === "fine-dispute") {
        const parsed = parseDirectFineSubject(d.subject);
        assert.deepEqual(
          parsed,
          { state, kind: d.kind },
          `${state} ${kind}: ${d.subject}`
        );
        assert.deepEqual(parseDirectFineSubject(`Fwd: ${d.subject}`), parsed);
        const letter = parseDirectFineLetter(d.body);
        assert.equal(letter.hoaName, "Maple Court HOA");
        assert.deepEqual(letter.fines, ["$300 on 2026-11-02 for smoking"]);
        assert.ok(d.body.includes("12 Maple Ct, Unit 4"));
      } else if (flow === "account-dispute") {
        const parsed = parseDirectAccountSubject(d.subject);
        assert.deepEqual(parsed, { state, kind }, d.subject);
        assert.deepEqual(parseDirectAccountSubject(`FW: ${d.subject}`), parsed);
      } else {
        assert.ok(
          isDirectOpening(d.subject) && directState(d.subject) === state,
          d.subject
        );
        assert.ok(isDirectOpening(`Fwd: Fwd: ${d.subject}`));
        const p = parseDirectBody(d.body, {
          sender: "pat@example.com",
          recipients: ["board@example.com", MAILBOX],
        });
        assert.equal(p.managerEmail, "board@example.com");
        assert.equal(p.need, "Fix the parking lot lights by Dec 20");
        assert.equal(p.managerPhone, "(401) 555-0100");
        assert.equal(p.name, "Pat Lee");
        assert.equal(p.hoaName, "Maple Court HOA");
      }
    }
  }
}

// 空白版本（AI 搜到页面但还没填）：方括号都在，收信程序收到也不会编内容。
const blank = buildDraft({ flow: "owner-request", state: "Rhode Island" });
assert.ok(blank.ok && blank.body.includes("[HOA name]") && blank.to === "");
assert.ok(
  blank.ok && blank.links.mailto.startsWith("mailto:?cc=contact%40fretgone.com")
);
const blankParsed = parseDirectBody(blank.ok ? blank.body : "", {
  sender: "a@b.com",
  recipients: [MAILBOX],
});
assert.equal(blankParsed.need, "");
assert.equal(blankParsed.hoaName, "");

// 漏抄送后转发：收件人只有我们，物业邮箱从转发头的 To: 取。
const fwd = [
  "---------- Forwarded message ---------",
  "From: Pat Lee <pat@example.com>",
  "Date: Thu, Dec 10, 2026 at 8:00 PM",
  "Subject: Owner request — Rhode Island [FG-FU-abc123def0]",
  "To: <manager@acme-mgmt.com>",
  "",
  blank.ok
    ? blank.body.replace(
        "[one sentence: what you need, and by when]",
        "Send the 2026 budget"
      )
    : "",
].join("\n");
assert.equal(
  parseDirectBody(fwd, { sender: "pat@example.com", recipients: [MAILBOX] })
    .managerEmail,
  "manager@acme-mgmt.com"
);
assert.equal(
  parseDirectBody(fwd, { sender: "pat@example.com", recipients: [MAILBOX] })
    .need,
  "Send the 2026 budget"
);

// 每次一个新编号。
assert.notEqual(
  buildDraft({ flow: "fine-dispute", state: "Illinois" }).url,
  undefined
);
const a = buildDraft({ flow: "fine-dispute", state: "Illinois" });
const b = buildDraft({ flow: "fine-dispute", state: "Illinois" });
assert.ok(a.ok && b.ok && a.reference !== b.reference);

// 预填链接：AI 拼出来的查询参数 → 信里填好；不认识的、坏的邮箱、我们自己的地址都丢掉。
const q = new URLSearchParams(
  "kind=condo&to=board@x.com,not-an-email,contact@fretgone.com&hoa=Lake%20Towers&fines=$100%20noise|$50%20trash&evil=1"
);
const i = inputFromParams("fine-dispute", "Illinois", q);
assert.equal(i.to, "board@x.com");
assert.deepEqual(i.fines, ["$100 noise", "$50 trash"]);
const filled = buildDraft(i);
assert.ok(
  filled.ok &&
    filled.subject.startsWith("Dispute of fines — Illinois condo [FG-FN-")
);
assert.ok(
  filled.ok &&
    filled.url.includes("kind=condo") &&
    filled.url.includes("hoa=Lake+Towers")
);
const boxes = inputFromParams(
  "account-dispute",
  "Texas",
  new URLSearchParams("problem=fees&problem=collection&problem=bogus")
);
assert.deepEqual(boxes.problems, ["fees", "collection"]);
const withCollector = buildDraft(boxes);
assert.ok(
  withCollector.ok && withCollector.extra?.body.includes("collection agency")
);
assert.ok(
  withCollector.ok && !withCollector.extra?.links.mailto.includes("cc="),
  "collector letter does not copy us"
);

// 只有 IL 这种两套法律的州才让选 condo；没有分开的州 kind=condo 也按 HOA 出（主题必须跟首页一致）。
const ga = buildDraft({
  flow: "fine-dispute",
  state: "Georgia",
  kind: "condo",
});
if (ga.ok && !ga.kindChoice) assert.ok(ga.subject.includes("Georgia HOA"));

assert.equal(
  agentName(
    "Mozilla/5.0 AppleWebKit/537.36; compatible; ChatGPT-User/1.0; +https://openai.com/bot"
  ),
  "chatgpt-user"
);
assert.equal(agentName("Claude-User/1.0"), "claude-user");
assert.equal(agentName("Mozilla/5.0 (iPhone)"), "browser");
assert.ok(llmsTxt().includes("/open/fine-dispute.md"));

console.log(
  `open guides ok: ${pages} drafts checked against the poller parsers`
);

// 给 AI 的说明书们。
{
  const full = llmsFullTxt();
  assert.ok(
    full.includes("### Illinois (condo)") && full.includes("### Wyoming")
  );
  assert.ok(
    !full.includes("FG-FN-xxxxxxxxxx"),
    "llms-full must not carry a reusable case code"
  );
  assert.ok(full.length < 400_000, `llms-full too big: ${full.length}`);
  const api = openApi();
  assert.equal(api.paths["/api/open/draft"].get.operationId, "draftHoaLetter");
  assert.ok(llmsTxt().includes("Parameters: `kind`, `to`"));
  console.log(`llms-full ${Math.round(full.length / 1024)} KB`);
}
