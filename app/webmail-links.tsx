"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { escalationTag, groupTag, newEscalationRef, newGroupRef, newOutsideRef, replyBy } from "@/workers/gmail/thread-tags.mjs";

/** 发信或寄出那一下把案号连同浏览器号记下（cookie 带着），到期时 escalation.mjs 才找得回是哪段对话。只记，不改别的。 */
function noteLetterTap(ref: string) {
  const data = JSON.stringify({ flow: "letter_ref", step: "tap", ref });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    void fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
}

/** 自己寄纸质信的人点“我寄出了”：从自己邮箱发一封只给我们的，正文是信。收信程序照邮件发出的信立案、计时（escalation.mjs）。
 * outside：收信的是小区以外的人，到期那封换一种写法。 */
export function MailedIt({ subject, body, outside, zh = false, onOpen }: { subject: string; body: string; outside: boolean; zh?: boolean; onOpen?: () => void }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [ref] = useState(() => (outside ? newOutsideRef() : newEscalationRef()));
  const by = ready ? replyBy(body, new Date().toLocaleDateString("en-CA")) : "";
  const byDay = by ? new Date(`${by}T12:00:00`).toLocaleDateString(zh ? "zh-CN" : "en-US", { month: "long", day: "numeric" }) : "";
  return (
    <p style={{ margin: "10px 0 12px", fontSize: 15, lineHeight: 1.4 }}>
      <a style={{ textDecoration: "underline", display: "inline-flex", alignItems: "center", minHeight: 44 }}
        onClick={() => { noteLetterTap(ref); onOpen?.(); }} href={ready ? `mailto:contact@fretgone.com?subject=${encodeURIComponent(`${subject} ${escalationTag(ref)}`)}&body=${encodeURIComponent(body)}` : undefined}>
        {zh ? `我寄出了：发邮件告诉我们，${byDay || "14 天后"}提醒您` : `I mailed it: tell us by email, and we remind you ${byDay ? `on ${byDay}` : "in 14 days"}`}
      </a>
    </p>
  );
}

/** 点发邮件没反应、邮箱里信不全时的退路。 */
export function CopyLetter({ text, zh = false }: { text: string; zh?: boolean }) {
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  return (
    <button type="button" style={{ border: 0, background: "none", padding: "0 10px", minHeight: 44, color: "#09364e", font: "inherit", fontSize: 15, textDecoration: "underline", cursor: "pointer" }}
      onClick={() => { void copyText(text).then((ok) => setCopied(ok ? "yes" : "no")); }}>
      {copied === "yes" ? (zh ? "已复制" : "Copied") : copied === "no" ? (zh ? "没复制成，请点开全文自己选中复制" : "Could not copy. Open the letter and select it.") : zh ? "复制这封信" : "Copy the letter"}
    </button>
  );
}
const copyText = (text: string) => navigator.clipboard?.writeText(text).then(() => true, () => false) ?? Promise.resolve(false);

/** 超过这个长度，有的邮件程序（mailto）或网页邮箱（网址）会截掉或打不开：点的时候顺手复制一份。 */
const LONG_MAILTO = 2000, LONG_WEB = 7500;

// 电脑上很多人没有默认邮件程序，mailto 会弹出"你要如何打开"。所以同时给 Gmail / Outlook 网页版写信入口。
// watch：升级接力（workers/gmail/escalation.mjs）。信抄送 contact@、主题带标签，对方 14 天没回我们给业主发一封写好的第二封。
// 只给“业主写给对方、对方该回话”的信打开；罚款、账单有自己的跟进，不开。发信的永远是业主自己。
export function DraftLinks({ to = "", cc: ccIn = "", subject: subjectIn, body, className, onOpen, disabled: off, watch = false, zh = false, fallback = false }: {
  zh?: boolean; /** 对话里的信：卡片上只有一个“去我的邮箱发送”，别的什么都不放（jimmy 2027-01-02）。 */ fallback?: boolean;
  to?: string; cc?: string; subject: string; body: string; className: string; onOpen?: () => void; disabled?: boolean; watch?: boolean | "group" | "remind";
}) {
  const e = encodeURIComponent;
  // 首页是部署时生成好的静态页：服务器那份链接里的追踪编号人人相同，日期也停在部署那天，而 React 接管页面时不会改已有的 href。
  // 没动过任何栏位就点发信的人会用到它（2026-12-19 本地看控制台发现）。所以等页面接管后才给链接。
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const disabled = off || !ready;
  const [ref] = useState(() => (watch === "group" ? newGroupRef() : watch === "remind" ? newOutsideRef() : newEscalationRef()));
  // "remind"：收信的是小区以外的人，信里没有我们。业主寄出后点一下，从自己邮箱发一封只给我们的“寄了”。
  const remind = watch === "remind";
  const tracked = watch === true || remind;
  // 标题自带案号的信也记：催办（FU）、罚款异议（FN）、账户纠正（AC）、公开记录（PR）、记录回信（BR）。
  // 对方回信或电话打完时，收信程序靠它找回是哪段对话。
  const called = subjectIn.match(/\[FG-(?:FU|FN|AC|PR|BR)-([a-z0-9]{6,12})\]/i)?.[1]?.toLowerCase();
  // 联名请愿的开头信（special-meeting.mjs）也记；邻居的 Sign / Vote 信不记。
  const opened = /^(sign|vote):/i.test(subjectIn) ? undefined : subjectIn.match(/\[FG-SM-([a-z0-9]{6,12})\]/i)?.[1]?.toLowerCase();
  const noteTap = () => {
    if (called || opened) noteLetterTap((called || opened)!);
    // 邻居邀请（FG-GA）也记：邻居回信、到期汇总时 group-tally.mjs 靠它找回是哪段对话。
    else if (tracked || watch === "group") noteLetterTap(ref);
  };
  const tapped = () => { noteTap(); onOpen?.(); };
  if (remind) watch = false;
  // 信里写了答复日期就照它说（收信程序用同一个算法定到期日）。
  const by = ready && tracked ? replyBy(body, new Date().toLocaleDateString("en-CA")) : "";
  const byDay = by ? new Date(`${by}T12:00:00`).toLocaleDateString(zh ? "zh-CN" : "en-US", { month: "long", day: "numeric" }) : "";
  const cc = watch ? [...new Set([ccIn, "contact@fretgone.com"].filter(Boolean))].join(",") : ccIn;
  const subject = watch ? `${subjectIn} ${watch === "group" ? groupTag(ref) : escalationTag(ref)}` : subjectIn;
  const why = watch ? (
      <p style={{ margin: "6px 0 0" }}>
      {watch === "group"
        ? zh ? "信会抄送 contact@fretgone.com。请邻居点“回复全部”，7 天后我们把回复数发给您。不想要就删掉抄送。" : "Your email copies contact@fretgone.com. Ask neighbors to Reply all and we email you the totals in 7 days. Remove the copy if you do not want that."
        : zh ? `信会抄送 contact@fretgone.com：${byDay ? `到${byDay}` : "14 天"}没人回，我们给您写好第二封。不想要就删掉抄送。` : `Your email copies contact@fretgone.com: if no one answers ${byDay ? `by ${byDay}` : "in 14 days"} we send you a second letter. Remove the copy if you do not want that.`}
      </p>
  ) : null;
  const note = watch ? (
    <details style={{ margin: "6px 0 0", fontSize: 14 }}>
      <summary style={{ cursor: "pointer", color: "#09364e", minHeight: 44, display: "flex", alignItems: "center", fontSize: 15 }}>{zh ? "为什么抄送 contact@fretgone.com" : "Why this copies contact@fretgone.com"}</summary>
      {why}
    </details>
  ) : remind ? (
    <p style={{ margin: "6px 0 0", fontSize: 15 }}>
      {zh ? "信里没有我们。寄出以后：" : "We are not on this letter. After you send it:"}
      <a style={{ textDecoration: "underline", display: "flex", alignItems: "center", minHeight: 44, lineHeight: 1.4 }}
        onClick={() => !disabled && noteTap()} href={disabled ? undefined : `mailto:contact@fretgone.com?subject=${e(`${subjectIn} ${escalationTag(ref)}`)}&body=${e(`${to ? `To: ${to}\n\n` : ""}${body}`)}`}>
        {zh ? `告诉我们一声，${byDay || "14 天后"}提醒您` : `Tell us, and we remind you ${byDay ? `on ${byDay}` : "in 14 days"}`}
      </a>
    </p>
  ) : null;
  // 手机上 mailto 会打开自带邮件 App，最顺手，放第一个；电脑上先给网页版。
  const [mobile, setMobile] = useState(false);
  const [os, setOs] = useState<"ios" | "android" | "">("");
  useEffect(() => {
    const ua = navigator.userAgent;
    setMobile(/Android|iPhone|iPad|iPod|Mobile/i.test(ua) || matchMedia("(max-width: 600px)").matches);
    setOs(/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? "ios" : /Android/i.test(ua) ? "android" : "");
  }, []);
  // 2026-12-11 jimmy：手机上点 Gmail 竟然打开网页版。手机上改成直接打开 Gmail / Outlook App；
  // 没装 App 时（页面 1.5 秒后还在前台）退回网页版。电脑照旧开网页版。
  const mailto = `${e(to)}?cc=${e(cc)}&subject=${e(subject)}&body=${e(body)}`;
  const appHref = (app: "gmail" | "outlook", web: string) => {
    if (os === "ios") return app === "gmail"
      ? `googlegmail://co?to=${e(to)}&cc=${e(cc)}&subject=${e(subject)}&body=${e(body)}`
      : `ms-outlook://compose?to=${e(to)}&cc=${e(cc)}&subject=${e(subject)}&body=${e(body)}`;
    if (os === "android") return `intent:${mailto}#Intent;scheme=mailto;package=${app === "gmail" ? "com.google.android.gm" : "com.microsoft.office.outlook"};S.browser_fallback_url=${e(web)};end`;
    return web;
  };
  // 点过之后说一句（没打开怎么办、信太长怎么办），不让一下点下去像什么都没发生。
  const [after, setAfter] = useState<"" | "sent" | "long">("");
  const letterText = `${subject}\n\n${body}`;
  const leaving = (href: string) => {
    if (!fallback) return;
    const long = href.startsWith("mailto:") ? !mobile && href.length > LONG_MAILTO : href.length > LONG_WEB;
    if (!long) return setAfter("sent");
    void copyText(letterText).then((ok) => setAfter(ok ? "long" : "sent"));
  };
  const [choose, setChoose] = useState(false);
  const openApp = (href: string, web: string) => (event: React.MouseEvent) => {
    if (disabled) return;
    tapped();
    leaving(web);
    if (os !== "ios" || href === web) return;
    // iOS 没装 App 时自定义链接没反应：1.5 秒后页面还在前台，就打开网页版。
    event.preventDefault();
    const t = setTimeout(() => { if (!document.hidden) window.location.href = web; }, 1500);
    document.addEventListener("visibilitychange", () => clearTimeout(t), { once: true });
    window.location.href = href;
  };
  const links = [
    { label: zh && fallback ? "打开 Gmail" : "Open in Gmail", href: `https://mail.google.com/mail/?view=cm&fs=1&to=${e(to)}&cc=${e(cc)}&su=${e(subject)}&body=${e(body)}`, web: true },
    { label: zh && fallback ? "打开 Outlook" : "Open in Outlook", href: `https://outlook.live.com/mail/0/deeplink/compose?to=${e(to)}&cc=${e(cc)}&subject=${e(subject)}&body=${e(body)}`, web: true },
    { label: zh && fallback ? "其他邮件程序" : "Other email app", href: `mailto:${e(to)}?cc=${e(cc)}&subject=${e(subject)}&body=${e(body)}`, web: false },
  ];
  if (mobile) links.unshift({ ...links.pop()!, label: zh ? "打开邮件发送" : "Open email app" });
  // 对话里只露一个按钮。手机直接交给系统的邮件程序；电脑上很多人只用网页邮箱、系统没设邮件程序，所以点了再就地选。
  if (fallback) {
    const send = zh ? "去我的邮箱发送" : "Send from my email";
    const full = { justifyContent: "center", width: "100%", position: "static" } as const;
    return (
      <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
        {mobile ? (
          <a className={className} style={{ ...full, position: "sticky", bottom: 8, zIndex: 2 }} href={disabled ? undefined : `mailto:${mailto}`} aria-disabled={disabled}
            onClick={() => { if (disabled) return; tapped(); leaving(`mailto:${mailto}`); }}>
            {send} <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        ) : (
          <button type="button" className={className} style={{ ...full, cursor: "pointer" }} disabled={disabled} aria-expanded={choose} onClick={() => setChoose(!choose)}>
            {send} <ArrowUpRight size={16} aria-hidden="true" />
          </button>
        )}
        {!mobile && choose && (
          <p style={{ margin: 0, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 20, fontSize: 15 }}>
            {links.map((l) => (
              <a key={l.label} href={l.href} target={l.web ? "_blank" : undefined} rel="noopener noreferrer" style={{ textDecoration: "underline", display: "inline-flex", alignItems: "center", minHeight: 44 }}
                onClick={() => { tapped(); leaving(l.href); }}>
                {l.web ? l.label.replace(/^(Open in |打开 )/, "") : zh ? "其他邮件程序" : "Other email app"}
              </a>
            ))}
          </p>
        )}
        {after === "long" && <p role="status" style={{ margin: 0, textAlign: "center", fontSize: 14, lineHeight: 1.4 }}>{zh ? "这封信很长，也替您复制了一份：邮箱里要是不全，粘贴进去。" : "This letter is long, so we copied it too. If your email cuts it off, paste it in."}</p>}
      </div>
    );
  }
  if (mobile) {
    // 手机：一个主按钮占满宽度，网页版退成一行小字链接，别堆三个大按钮。
    const [main, ...rest] = links;
    return (
      <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
        <a className={className} style={{ position: "sticky", bottom: 8, zIndex: 2, justifyContent: "center", width: "100%", boxShadow: "0 6px 16px rgba(0,0,0,0.18)" }} href={disabled ? undefined : main.href}
          aria-disabled={disabled} onClick={() => { if (disabled) return; tapped(); leaving(main.href); }}>
          {main.label} <ArrowUpRight size={16} aria-hidden="true" />
        </a>
        <p style={{ margin: 0, textAlign: "center", fontSize: 15, display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: 4 }}>
          {rest.map((l, i) => {
            const href = appHref(l.label.includes("Gmail") ? "gmail" : "outlook", l.href);
            return (
              <span key={l.label}>{i ? " · " : zh ? "或 " : "Or "}
                <a href={disabled ? undefined : href} style={{ textDecoration: "underline", display: "inline-flex", alignItems: "center", minHeight: 44, padding: "0 10px" }} onClick={openApp(href, l.href)}>{l.label.replace("Open in ", "")}</a>
              </span>
            );
          })}
        </p>
        {note}
      </div>
    );
  }
  return (
    <div style={{ position: "static", display: "flex", flexWrap: "wrap", gap: 8, justifyContent: fallback ? "flex-start" : "flex-end", marginTop: 8 }}>
      {links.map((l) => (
        <a key={l.label} className={className} style={{ position: "static" }} href={disabled ? undefined : l.href} aria-disabled={disabled}
          target={l.web ? "_blank" : undefined} rel="noopener noreferrer" onClick={() => { if (disabled) return; tapped(); leaving(l.href); }}>
          {l.label} <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      ))}
      <div style={{ flexBasis: "100%" }}>{note}</div>
    </div>
  );
}

/** 点了把递交日期发给我们：记下编号和浏览器（cookie 带着），收到信后回执接回这段对话（workers/gmail/filing-receipt.mjs）。 */
export function noteFiling(ref: string, zh: boolean) {
  const data = JSON.stringify({ flow: "filing_ref", step: "tap", ref, detail: zh ? "zh" : "en" });
  if (!navigator.sendBeacon?.("/api/fretgone/event", new Blob([data], { type: "application/json" }))) {
    void fetch("/api/fretgone/event", { method: "POST", headers: { "content-type": "application/json" }, body: data, keepalive: true }).catch(() => {});
  }
}
