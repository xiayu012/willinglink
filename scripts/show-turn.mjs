// 看一段对话每一步递进去什么、出来什么、多久、多少钱（fretgone.ai_call）。只读，只在自己电脑上看，不要贴出去：里面是访客写的话。
// 用法：node scripts/show-turn.mjs            最近 20 段对话的编号
//       node scripts/show-turn.mjs <cid> [第几回合]
//       node scripts/show-turn.mjs text <编号>  那份说明书或工具说明的原文
// 连接串只从环境变量 POSTGRES_URL 拿，不打印。
import postgres from "postgres";

const url = process.env.POSTGRES_URL?.trim();
if (!url) { console.error("POSTGRES_URL is not set"); process.exit(1); }
const [what, more] = process.argv.slice(2);
const sql = postgres(url, { max: 1, idle_timeout: 5 });
const when = (d) => new Date(d).toLocaleString("en-US", { timeZone: "America/Los_Angeles" });
const usd = (x) => (x === null ? "$?" : `$${Number(x).toFixed(5)}`);
try {
  await sql.begin("read only", async (q) => {
    if (!what) {
      for (const r of await q`select cid, max(at) as at, max(turn) as turns, count(*)::int as steps, sum(usd) as usd, count(error)::int as bad, bool_or(test) as test from fretgone.ai_call group by cid order by max(at) desc limit 20`)
        console.log(`${r.cid}  ${when(r.at)}  turns ${r.turns}  steps ${r.steps}  ${usd(r.usd)}  errors ${r.bad}${r.test ? "  test" : ""}`);
      return;
    }
    if (what === "text") {
      const [r] = await q`select body from fretgone.ai_call_text where hash = ${more ?? ""}`;
      console.log(r?.body ?? "not found");
      return;
    }
    const rows = await q`select * from fretgone.ai_call where cid = ${what} ${more ? q`and turn = ${Number(more)}` : q``} order by turn, at, step`;
    if (!rows.length) console.log("nothing recorded for that conversation");
    let turn = 0;
    for (const r of rows) {
      if (r.turn !== turn) console.log(`\n########## turn ${(turn = r.turn)}${r.test ? " (test)" : ""}`);
      console.log(`\n===== ${r.step}. ${r.kind} ${r.name}${r.why ? ` for ${r.why}` : ""}  ${when(r.at)}  ${r.ms ?? "?"} ms  ${r.kind === "tool" ? "" : usd(r.usd)}${r.error ? `  ERROR ${r.error}` : ""}${r.fixed ? `  [fixed text ${r.fixed}]` : ""}`);
      console.log(`--- in\n${r.input}\n--- out\n${r.output}`);
    }
    console.log(`\n${rows.length} steps, ${usd(rows.reduce((n, r) => n + Number(r.usd ?? 0), 0))}`);
  });
} catch (e) {
  console.error("could not read:", e?.code ?? e?.name ?? "unknown");
  process.exitCode = 1;
} finally {
  await sql.end().catch(() => {});
}
