"use client";

// 认浏览器号。这里原来还有信框下面的“发给本人”按钮（jimmy 2027-01-02 删掉：分享浮钮就够了）；已经发出去的链接 /for/… 照常能用。

/** 做链接、认领都要认浏览器号；它是页面另一段代码种的，没种上就在这里补。 */
export function browserId() {
  if (/(?:^|;\s*)fg_vid=[a-z0-9-]{8,40}/.test(document.cookie)) return;
  document.cookie = `fg_vid=${crypto.randomUUID()}; Path=/; Max-Age=63072000; SameSite=Lax; Secure`;
}
