"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";

// 电脑上很多人没有默认邮件程序，mailto 会弹出"你要如何打开"。所以同时给 Gmail / Outlook 网页版写信入口。
export function DraftLinks({ to = "", cc = "", subject, body, className, onOpen, disabled }: {
  to?: string; cc?: string; subject: string; body: string; className: string; onOpen?: () => void; disabled?: boolean;
}) {
  const e = encodeURIComponent;
  // 手机上 mailto 会打开自带邮件 App，最顺手，放第一个；电脑上先给网页版。
  const [mobile, setMobile] = useState(false);
  useEffect(() => setMobile(/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || matchMedia("(max-width: 600px)").matches), []);
  const links = [
    { label: "Open in Gmail", href: `https://mail.google.com/mail/?view=cm&fs=1&to=${e(to)}&cc=${e(cc)}&su=${e(subject)}&body=${e(body)}`, web: true },
    { label: "Open in Outlook", href: `https://outlook.live.com/mail/0/deeplink/compose?to=${e(to)}&cc=${e(cc)}&subject=${e(subject)}&body=${e(body)}`, web: true },
    { label: "Other email app", href: `mailto:${e(to)}?cc=${e(cc)}&subject=${e(subject)}&body=${e(body)}`, web: false },
  ];
  if (mobile) links.unshift({ ...links.pop()!, label: "Open email app" });
  if (mobile) {
    // 手机：一个主按钮占满宽度，网页版退成一行小字链接，别堆三个大按钮。
    const [main, ...rest] = links;
    return (
      <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
        <a className={className} style={{ position: "static", justifyContent: "center", width: "100%" }} href={disabled ? undefined : main.href}
          aria-disabled={disabled} onClick={() => !disabled && onOpen?.()}>
          {main.label} <ArrowUpRight size={16} aria-hidden="true" />
        </a>
        <p style={{ margin: 0, textAlign: "center", fontSize: 14 }}>
          {rest.map((l, i) => (
            <span key={l.label}>{i ? " · " : "Or "}
              <a href={disabled ? undefined : l.href} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}
                onClick={() => !disabled && onOpen?.()}>{l.label.replace("Open in ", "")}</a>
            </span>
          ))}
        </p>
      </div>
    );
  }
  return (
    <div style={{ position: "static", display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "flex-end", marginTop: 8 }}>
      {links.map((l) => (
        <a key={l.label} className={className} style={{ position: "static" }} href={disabled ? undefined : l.href} aria-disabled={disabled}
          target={l.web ? "_blank" : undefined} rel="noopener noreferrer" onClick={() => !disabled && onOpen?.()}>
          {l.label} <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      ))}
    </div>
  );
}
