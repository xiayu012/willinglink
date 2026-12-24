import assert from "node:assert/strict";
import Module from "node:module";

// 2026-12-24 线上实走漏过的：开照片记录的业主在传照片时身份是 asker，不是 owner。
const load = (Module as unknown as { _load: (...a: unknown[]) => unknown })._load;
const ran: string[] = [];
(Module as unknown as { _load: unknown })._load = function (name: string, ...rest: unknown[]) {
  if (name === "server-only") return {};
  if (name === "./photo-step") return { photoStep: async (_c: unknown, person: string) => { ran.push(person); } };
  return load.call(this, name, ...rest);
};

async function main() {
  const { afterPhoto } = await import("./photos");
  const photo = (role: string, evidenceFor?: string) => ({ id: "x", me: { id: role + (evidenceFor ?? ""), role }, c: { ref: "r", data: { evidence: true, evidenceFor } }, bytes: Buffer.from("x"), mime: "image/jpeg" }) as never;
  await afterPhoto(photo("asker", "record"));
  await afterPhoto(photo("asker"));
  assert.deepEqual(ran, ["askerrecord"]);
  console.log("photo-after ok");
}
main();
