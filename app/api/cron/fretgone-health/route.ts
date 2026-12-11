import { randomBytes } from "node:crypto";
import { sqlClient } from "@/lib/fretgone/emergency/store";
import { textTo, twilioHealth } from "@/workers/gmail/ai-call.mjs";
import { healthInbox, healthSubject, opsAlertText } from "@/workers/gmail/health.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// 紧急维修链路自检（2026-12-11 jimmy："等到突然发生事情的时候，我们这个东西就失效了"）。每 5 分钟跑一次：
// 1) 收信程序心跳超过 10 分钟没更新 → 报警（死人开关：程序挂了自己报不了警，所以由这里替它报）。
// 2) 每 6 小时从 AgentMail 测试邮箱给 contact@ 发一封演练邮件，收信程序收到后回 OK：
//    10 分钟没收到、或 OK 回信 15 分钟内没送到 → 报警。这一圈走的就是业主报紧急维修时的那条真实路径。
// 3) 每小时看一次 Twilio 账户状态和余额；任何一通紧急电话拨不出去 → 报警。
// 报警发给运维号码（短信）和运维邮箱（经 AgentMail 发，不经 Gmail：Gmail 坏了的时候也要发得出去）。
// 同一种问题没恢复前只报一次；恢复了再发一条「恢复正常」。

const AGENTMAIL = "https://api.agentmail.to/v0";
const RESOLVABLE = ["poller_down", "mail_chain", "twilio_account"] as const;
type Problem = { kind: string; detail: string; bucket?: string };

async function agentmail(method: string, path: string, body?: unknown) {
  const key = process.env.AGENTMAIL_API_KEY?.trim();
  if (!key) return null;
  const res = await fetch(`${AGENTMAIL}${path}`, {
    method,
    headers: { authorization: `Bearer ${key}`, ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`AgentMail ${res.status}`);
  return res.json();
}

async function notify(text: string) {
  const phone = process.env.FRETGONE_OPS_PHONE?.trim();
  const email = process.env.FRETGONE_OPS_EMAIL?.trim();
  const inbox = encodeURIComponent(healthInbox());
  await Promise.all([
    phone ? textTo(phone, text).catch((e: Error) => console.error("[health] ops text failed:", e.message)) : null,
    email ? agentmail("POST", `/inboxes/${inbox}/messages/send`, { to: [email], subject: text.split("\n")[0].slice(0, 120), text }).catch((e: Error) => console.error("[health] ops email failed:", e.message)) : null,
  ]);
}

export async function GET(request: Request) {
  // Vercel 免费版定时任务一天只能跑一次（带 CRON_SECRET），每 5 分钟由 GitHub Actions 来敲（.github/workflows/fretgone-health.yml，
  // 公开仓库放不了密钥，靠 user-agent 认）。这个检查是幂等的：被人冒充调用，最多是提前做一次本来就会做的检查，报警也有去重。
  const secret = process.env.CRON_SECRET?.trim();
  const viaVercel = secret ? request.headers.get("authorization") === `Bearer ${secret}` : /vercel-cron/i.test(request.headers.get("user-agent") || "");
  const viaGithub = /fretgone-health-check/i.test(request.headers.get("user-agent") || "");
  if (!viaVercel && !viaGithub) return new Response("unauthorized", { status: 401 });
  const sql = sqlClient();
  const problems: Problem[] = [];
  // 这一轮真正检查过的项：只有查过、且这次没问题，才算「恢复」（Twilio 每小时才查一次，中间几轮不算恢复）。
  const checked = new Set<string>(["poller_down", "mail_chain"]);
  try {
    // 1) 心跳
    const [b] = await sql`select round(extract(epoch from now() - at) / 60)::int as minutes from fretgone.health_beat where name = 'gmail-poller'`;
    if (!b || b.minutes > 10) problems.push({ kind: "poller_down", detail: b ? `Last heartbeat ${b.minutes} minutes ago.` : "No heartbeat yet." });

    // 2) 邮件演练
    const [d] = await sql`select id, round(extract(epoch from now() - sent_at) / 60)::int as age, seen_at, replied_at, answer_seen_at,
      round(extract(epoch from now() - replied_at) / 60)::int as reply_age from fretgone.health_drill order by sent_at desc limit 1`;
    // 还在等回信的这一轮不算「恢复」，等它真走通了才算。
    if (d && !d.replied_at && d.age <= 10) checked.delete("mail_chain");
    if (d && !d.replied_at && d.age > 10) problems.push({ kind: "mail_chain", detail: d.seen_at ? "Test email was read but the reply did not send." : "Test email was not read within 10 minutes." });
    if (d && d.replied_at && !d.answer_seen_at) {
      const list = await agentmail("GET", `/inboxes/${encodeURIComponent(healthInbox())}/messages?limit=20`).catch(() => null);
      const got = (list?.messages || []).some((m: { subject?: string }) => String(m.subject || "").includes(`OK ${healthSubject(d.id)}`));
      if (got) { await sql`update fretgone.health_drill set answer_seen_at = now() where id = ${d.id}`; d.answer_seen_at = new Date(); }
      else if (d.reply_age > 15) problems.push({ kind: "mail_chain", detail: "Our reply to the test email was not delivered." });
      else checked.delete("mail_chain");
    }
    // 平时每 6 小时一次；上一次没走通就 30 分钟后再试，好尽快确认恢复。
    const lastFailed = d && (!d.replied_at || !d.answer_seen_at);
    if (!d || d.age >= 360 || (lastFailed && d.age >= 30)) {
      const id = randomBytes(6).toString("hex");
      const sent = await agentmail("POST", `/inboxes/${encodeURIComponent(healthInbox())}/messages/send`, {
        to: [process.env.GOOGLE_GMAIL_WATCHED_ADDRESS?.trim() || "contact@fretgone.com"],
        subject: healthSubject(id),
        text: "Automated check. No action needed.",
      }).catch((e: Error) => { console.error("[health] drill send failed:", e.message); return null; });
      if (sent) await sql`insert into fretgone.health_drill (id) values (${id})`;
    }

    // 3) Twilio：每小时一次（GitHub 的定时会晚几分钟，所以按上次检查时间算，不按整点）
    const [tw] = await sql`select 1 from fretgone.health_beat where name = 'twilio-check' and at > now() - interval '55 minutes'`;
    if (!tw) {
      await sql`insert into fretgone.health_beat (name, at) values ('twilio-check', now()) on conflict (name) do update set at = now()`;
      checked.add("twilio_account");
      const t = await twilioHealth().catch((e: Error) => ({ ok: false, detail: e.message, balance: null }));
      if (!t.ok) problems.push({ kind: "twilio_account", detail: "detail" in t ? String(t.detail) : "" });
      else if (t.balance != null && t.balance < 5) problems.push({ kind: "twilio_balance", detail: `Balance $${t.balance.toFixed(2)}.`, bucket: new Date().toISOString().slice(0, 10) });
    }
    const failed = await sql`select token, result from fretgone.emergency_call where status = 'failed' and created_at > now() - interval '1 day'`;
    for (const f of failed) problems.push({ kind: "call_failed", detail: String(f.result || ""), bucket: f.token });
    const drills = await sql`select token from fretgone.emergency_drill where status in ('failed', 'canceled') and created_at > now() - interval '1 day'`;
    for (const x of drills) problems.push({ kind: "call_failed", detail: "A TEST drill call could not be placed.", bucket: x.token });

    // 报警：可恢复的问题在恢复前只报一次；一次性的问题按 bucket 去重。
    for (const p of problems) {
      if ((RESOLVABLE as readonly string[]).includes(p.kind)) {
        const [open] = await sql`select 1 from fretgone.ops_alert where kind = ${p.kind} and resolved_at is null`;
        if (open) continue;
        await sql`insert into fretgone.ops_alert (kind, bucket, detail) values (${p.kind}, ${new Date().toISOString()}, ${p.detail})`;
      } else {
        const fresh = await sql`insert into fretgone.ops_alert (kind, bucket, detail, resolved_at) values (${p.kind}, ${p.bucket || ""}, ${p.detail}, now()) on conflict do nothing returning kind`;
        if (!fresh.length) continue;
      }
      await notify(opsAlertText(p.kind, p.detail));
    }
    const bad = new Set(problems.map((p) => p.kind));
    const fine = [...checked].filter((k) => !bad.has(k));
    const healed = fine.length ? await sql`update fretgone.ops_alert set resolved_at = now() where resolved_at is null and kind = any(${fine}) returning kind` : [];
    if (healed.length) await notify(opsAlertText("recovered", healed.map((h) => h.kind).join(", ")));
    return Response.json({ ok: problems.length === 0, problems });
  } finally {
    await sql.end();
  }
}
