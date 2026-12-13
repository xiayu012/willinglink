import assert from "node:assert/strict";
import { cleanUrl, shouldLogVisit, visitRow } from "./visit";

const headers = new Headers({
  "x-real-ip": "203.0.113.7",
  "x-vercel-ip-city": "San%20Jose",
  "user-agent": "Mozilla/5.0",
  cookie: "a=1",
  authorization: "Bearer x",
  "x-vercel-oidc-token": "eyJ",
  referer: "https://fretgone.com/board/AbCdEf0123456789xyz?token=abc&q=1",
});
const row = visitRow(headers, "https://fretgone.com/board/AbCdEf0123456789xyz?code=123456", "GET");
assert.equal(row.ip, "203.0.113.7");
assert.equal(row.city, "San Jose");
assert.equal(row.path, "https://fretgone.com/board/:id?code=hidden");
assert.equal(row.referer, "https://fretgone.com/board/:id?token=hidden&q=1");
assert.doesNotMatch(JSON.stringify(row), /a=1|Bearer|eyJ|AbCdEf0123456789xyz/);
assert.equal(cleanUrl("/open/fine-dispute/new-hampshire"), "/open/fine-dispute/new-hampshire");
assert.equal(shouldLogVisit("/", new Headers()), true);
assert.equal(shouldLogVisit("/llms.txt", new Headers()), true);
assert.equal(shouldLogVisit("/open/fine-dispute.md", new Headers()), true);
assert.equal(shouldLogVisit("/favicon.ico", new Headers()), false);
assert.equal(shouldLogVisit("/_next/data/x.json", new Headers()), false);
assert.equal(shouldLogVisit("/api/cron/outreach", new Headers()), false);
assert.equal(shouldLogVisit("/", new Headers({ "next-router-prefetch": "1" })), false);
console.log("visit tests passed");
