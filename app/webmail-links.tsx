"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";

// 电脑上很多人没有默认邮件程序，mailto 会弹出"你要如何打开"。所以同时给 Gmail / Outlook 网页版写信入口。
export function DraftLinks({ cc, subject, body, className, onOpen, disabled }: {
  cc: string; subject: string; body: string; className: string; onOpen?: () => void; disabled?: boolean;
}) {
  const e = encodeURIComponent;
  // 手机上 mailto 会打开自带邮件 App，最顺手，放第一个；电脑上先给网页版。
  const [mobile, setMobile] = useState(false);
  useEffect(() => setMobile(/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)), []);
  const links = [
    { label: "Open in Gmail", href: `https://mail.google.com/mail/?view=cm&fs=1&cc=${e(cc)}&su=${e(subject)}&body=${e(body)}`, web: true },
    { label: "Open in Outlook", href: `https://outlook.live.com/mail/0/deeplink/compose?cc=${e(cc)}&subject=${e(subject)}&body=${e(body)}`, web: true },
    { label: "Other email app", href: `mailto:?cc=${e(cc)}&subject=${e(subject)}&body=${e(body)}`, web: false },
  ];
  if (mobile) links.unshift({ ...links.pop()!, label: "Open email app" });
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
