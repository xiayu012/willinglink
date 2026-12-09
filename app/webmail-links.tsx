"use client";

import { ArrowUpRight } from "lucide-react";

// 电脑上很多人没有默认邮件程序，mailto 会弹出"你要如何打开"。所以同时给 Gmail / Outlook 网页版写信入口。
export function DraftLinks({ cc, subject, body, className, onOpen, disabled }: {
  cc: string; subject: string; body: string; className: string; onOpen?: () => void; disabled?: boolean;
}) {
  const e = encodeURIComponent;
  const links = [
    { label: "Open in Gmail", href: `https://mail.google.com/mail/?view=cm&fs=1&cc=${e(cc)}&su=${e(subject)}&body=${e(body)}`, web: true },
    { label: "Open in Outlook", href: `https://outlook.live.com/mail/0/deeplink/compose?cc=${e(cc)}&subject=${e(subject)}&body=${e(body)}`, web: true },
    { label: "Other email app", href: `mailto:?cc=${e(cc)}&subject=${e(subject)}&body=${e(body)}`, web: false },
  ];
  return (
    <div style={{ position: "absolute", right: 12, bottom: 12, left: 12, display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "flex-end" }}>
      {links.map((l) => (
        <a key={l.label} className={className} style={{ position: "static" }} href={disabled ? undefined : l.href} aria-disabled={disabled}
          target={l.web ? "_blank" : undefined} rel="noopener noreferrer" onClick={() => !disabled && onOpen?.()}>
          {l.label} <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      ))}
    </div>
  );
}
