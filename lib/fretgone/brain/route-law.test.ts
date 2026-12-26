import assert from "node:assert/strict";
import { excerpt, headingAt, parseCites, pickPassage } from "./route-law";
import { routeLines } from "./similar-routes";

const got = (s: string, known = "") => parseCites(s, known).map((c) => `${c.state} ${c.act ? `${c.act} ` : ""}${c.sec}`);
assert.deepEqual(got("加州民法典5900起"), ["CA 5900"]);
assert.deepEqual(got("Cal. Civ. Code §§5855, 4040, 5850"), ["CA 5855", "CA 4040", "CA 5850"]);
assert.deepEqual(got("Cal. Civ. Code 5200-5215"), ["CA 5200", "CA 5215"]);
assert.deepEqual(got("Tex. Prop. Code 209.006-209.007"), ["TX 209.006", "TX 209.007"]);
assert.deepEqual(got("765 ILCS 605/18、19（未读原文）"), ["IL 765 ILCS 605 18", "IL 765 ILCS 605 19"]);
assert.deepEqual(got("章程；42 U.S.C. §3604(f)(3)"), ["US 42 USC 3604"]);
assert.deepEqual(got("A.R.S. §33-1803 或 §33-1242（按社区类型，待读原文）"), ["AZ 33-1803", "AZ 33-1242"]);
assert.deepEqual(got("Colo. Rev. Stat. 38-33.3-317"), ["CO 38-33.3-317"]);
assert.deepEqual(got("Va. Code §55.1-1815（本次未读原文）"), ["VA 55.1-1815"]);
assert.deepEqual(got("209.006"), ["TX 209.006"]);
assert.deepEqual(got("5515", "CA"), ["CA 5515"]);
assert.deepEqual(got("5515"), []);
assert.deepEqual(got("章程第15条，60天内，67-75% 通常"), []);
assert.deepEqual(got("RCW 64.90.580(3) 60天未书面拒绝视为批准"), []);

const text = "Sec. 209.006. NOTICE REQUIRED BEFORE ENFORCEMENT ACTION. (a) Before an association may suspend an owner's right, it must give written notice by certified mail. (b) The notice must describe the violation and state any amount due from the owner and allow a reasonable period to cure it.";
const p = (id: string, body: string, url = "https://statutes.capitol.texas.gov/x") => ({ id, body, url });
assert.equal(headingAt(text, "209.006"), 0);
assert.equal(headingAt("The association must give notice under Section 209.006 before suing, and the board records it in the minutes of the meeting.", "209.006"), -1);
assert.equal(headingAt("209.006 | Notice\n209.007 | Hearing\n209.008 | Fees", "209.006"), -1);
assert.equal(headingAt(text.replace("209.006.", "209.0061."), "209.006"), -1);
assert.equal(pickPassage({ state: "TX", sec: "209.006" }, [p("mention", "See Section 209.006 for notice rules that apply to these actions."), p("own", text)])?.id, "own");
assert.ok(excerpt(text + " More words follow here.".repeat(60), "209.006", "cure period").length <= 600);

const f = { endsWhen: "撤销", steps: "业主→董事会：要听证\n业主→账户：停计费", cites: [{ line: 0, state: "TX", sec: "209.006", id: "own" }] };
const shown = routeLines(f, "TX", [p("own", text)], "fine notice");
assert.ok(shown.includes("要听证 (§ 209.006)") && shown.includes("Text of § 209.006"), shown);
assert.ok(!routeLines(f, "FL", [p("own", text)]).includes("209.006"));
assert.ok(!routeLines(f, "", [p("own", text)]).includes("209.006"));
// 佛州整章页（2026-12-26：720.305 出现 95 次，全被当成库里没有）。
const fl = `s. 6, ch. 2024-221. 720.305&#x2003; Obligations of members; levy of fines. &#x2014; (1)&#x2003; ${"Each member must comply with this chapter. ".repeat(8)}`;
assert.equal(headingAt(fl, "720.305"), 20);
assert.equal(headingAt("Contents. 720.305&#x2003; Obligations of members. 720.306&#x2003; Meetings of members. 720.307&#x2003; Transition.", "720.305"), -1, "目录不算");
assert.ok(excerpt(fl, "720.305", "").startsWith("720.305 Obligations of members; levy of fines. — (1) Each"));
assert.deepEqual(parseCites("N.J.S.A. 46:8B-14(a)").map((c) => `${c.state} ${c.sec}`), ["NJ 46:8B-14"]);
assert.deepEqual(parseCites("N.J.S.A. 45:22A-45.2").map((c) => c.sec), ["45:22A-45.2"]);
assert.ok(headingAt(`\u00a7 55.1-1819 . Adoption and enforcement of rules. A. ${"Except as provided in this chapter. ".repeat(9)}`, "55.1-1819") >= 0, "弗州官网句点前有空格");
console.log("route-law ok");
