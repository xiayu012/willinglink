import assert from "node:assert/strict";
import { AREA_STATE } from "./area-codes";
import { cluesFor, profileFor } from "./clues";
import { STATES } from "./types";

(async () => {
  const none = async () => "";
  const web = (h: Record<string, string>) => cluesFor({ channel: "web", key: "web:abc", headers: new Headers(h) }, none);
  assert.deepEqual(await web({}), []);
  const near = await web({ "x-vercel-ip-country": "US", "x-vercel-ip-country-region": "TX", "x-vercel-ip-city": "Round%20Rock", "x-vercel-ip-postal-code": "78664", "x-vercel-ip-latitude": "30.5", "x-forwarded-for": "1.2.3.4" });
  assert.equal(near.length, 1);
  assert.ok(near[0].startsWith("Guess from their network: around Round Rock, Texas.") && !/78664|30\.5|1\.2\.3/.test(near[0]), near[0]);
  assert.match((await web({ "x-vercel-ip-country": "CA", "x-vercel-ip-country-region": "ON" }))[0], /outside the US \(CA\)/);
  assert.match((await cluesFor({ channel: "web", key: "web:abc", hoaName: "Fernhill HOA" }, async () => "state: Ohio (said)")).join("\n"), /On file[\s\S]*state: Ohio[\s\S]*Fernhill HOA/);

  const mail = await cluesFor({ channel: "email", key: "email:pat@fernhillhoa.org", fromName: "Pat Doe", headers: new Headers({ "x-vercel-ip-country": "US", "x-vercel-ip-country-region": "VA" }), text: "The fence.\n\nPat Doe\n12 Alder Court, Mesa, AZ 85201\n\nOn Monday someone wrote:\n> Austin, TX" }, async () => "never");
  assert.deepEqual(mail.map((l) => l.split(":")[0]), ["Guess from their email signature", "Guess from their email domain", "Name shown on their email"]);
  assert.ok(mail[0].includes("Mesa, Arizona") && !/Alder|85201/.test(mail.join()), mail.join("\n"));
  assert.deepEqual(await cluesFor({ channel: "email", key: "email:pat@gmail.com", text: "Thanks, OK" }, none), []);

  assert.match((await cluesFor({ channel: "sms", key: "sms:+15125550100" }, none))[0], /512: Texas/);
  assert.deepEqual(await cluesFor({ channel: "sms", key: "sms:+19995550100" }, none), []);
  assert.deepEqual([AREA_STATE.get("201"), AREA_STATE.get("787"), AREA_STATE.get("602")], ["New Jersey", "Puerto Rico", "Arizona"]);
  assert.deepEqual([...new Set(AREA_STATE.values())].filter((s) => !(STATES as readonly string[]).includes(s)), []);
  assert.match((await web({ "x-vercel-ip-country": "US", "x-vercel-ip-country-region": "DC" }))[0], /District of Columbia/);
  // 机房和 VPN：不猜州。家用宽带、手机网照猜。
  const at = (ip: string, more: Record<string, string> = {}) => ({ "x-forwarded-for": ip, "x-vercel-ip-country": "US", "x-vercel-ip-country-region": "IA", ...more });
  for (const ip of ["34.0.0.1", "3.5.140.2", "104.131.0.1", "160.79.104.10", "13.89.0.1"]) assert.deepEqual(await web(at(ip)), [], ip);
  for (const ip of ["73.15.10.2", "174.192.0.5", "99.100.1.1", "2601:647::1"]) assert.equal((await web(at(ip))).length, 1, ip);
  assert.deepEqual(await web(at("73.15.10.2", { "x-vercel-waf-source": "vpn" })), []);
  // 他说了州（英文、中文、缩写）：不再按网络猜。
  for (const said of ["I live in a condo in Texas.", "加州的公寓", "our HOA [FL] fined me"]) assert.deepEqual(await cluesFor({ channel: "web", key: "web:abc", headers: new Headers(at("73.15.10.2")), said }, none), [], said);
  assert.equal((await cluesFor({ channel: "web", key: "web:abc", headers: new Headers(at("73.15.10.2")), said: "The board fined me." }, none)).length, 1);
  // 不是网页的键、没配数据库：不给档案。
  assert.equal(await profileFor("email:a@b.com"), "");
  console.log("ok: clues");
  process.exit(0);
})();
