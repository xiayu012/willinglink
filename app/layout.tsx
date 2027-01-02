import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { Toaster } from "sonner";
import { PwaRegister } from "@/components/pwa-register";
import { VisitBeacon } from "./visit-beacon";
import { ThemeProvider } from "@/components/theme-provider";

import "./globals.css";
import { SessionProvider } from "next-auth/react";

export const metadata: Metadata = {
  metadataBase: new URL("https://fretgone.com"),
  title: "FretGone",
  description:
    "FretGone helps homeowners resolve HOA issues and coordinate community matters.",
  manifest: "/manifest.webmanifest",
};

export const viewport = {
  maximumScale: 1, // Disable auto-zoom on mobile Safari
};

const LIGHT_THEME_COLOR = "hsl(0 0% 100%)";
const DARK_THEME_COLOR = "hsl(240deg 10% 3.92%)";
const THEME_COLOR_SCRIPT = `\
(function() {
  var html = document.documentElement;
  var meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    document.head.appendChild(meta);
  }
  function updateThemeColor() {
    var isDark = html.classList.contains('dark');
    meta.setAttribute('content', isDark ? '${DARK_THEME_COLOR}' : '${LIGHT_THEME_COLOR}');
  }
  var observer = new MutationObserver(updateThemeColor);
  observer.observe(html, { attributes: true, attributeFilter: ['class'] });
  updateThemeColor();
})();`;

// 手机把旧页面从自己存的那份里翻出来时，样式文件早换名了，整页是光秃秃的字（jimmy 2027-01-02 连着三天碰到）。
// 样式没加载上就重新打开一次，一分钟内最多一次；和 public/stale.js 用同一个记号。
const STALE_PAGE_SCRIPT = `\
addEventListener('load', function() {
  try {
    var lost = [].some.call(document.querySelectorAll('link[rel="stylesheet"][href*="/_next/static/"]'), function(l) {
      try { return !l.sheet || !l.sheet.cssRules.length; } catch (e) { return true; }
    });
    if (!lost || !navigator.onLine || Date.now() - Number(sessionStorage.getItem('fg_stale') || 0) < 60000) return;
    sessionStorage.setItem('fg_stale', String(Date.now()));
    location.reload();
  } catch (e) {}
});`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      className={`${GeistSans.variable} ${GeistMono.variable}`}
      // `next-themes` injects an extra classname to the body element to avoid
      // visual flicker before hydration. Hence the `suppressHydrationWarning`
      // prop is necessary to avoid the React hydration mismatch warning.
      // https://github.com/pacocoursey/next-themes?tab=readme-ov-file#with-app
      lang="en"
      suppressHydrationWarning
    >
      <head>
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: "Required"
          dangerouslySetInnerHTML={{ __html: STALE_PAGE_SCRIPT }}
        />
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: "Required"
          dangerouslySetInnerHTML={{
            __html: THEME_COLOR_SCRIPT,
          }}
        />
      </head>
      <body className="antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          disableTransitionOnChange
          enableSystem
        >
          <Toaster position="top-center" />
          <PwaRegister />
        <VisitBeacon />
          <SessionProvider>{children}</SessionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
