import type { Metadata, Viewport } from "next";
import { BOOK_CONFIG } from "@/data/book";
import "./globals.css";

const pageTitle = BOOK_CONFIG.title.trim()
  ? `${BOOK_CONFIG.title.trim()} — ${BOOK_CONFIG.brandName}`
  : `${BOOK_CONFIG.brandName} — Onlayn buyurtma`;

export const metadata: Metadata = {
  title: pageTitle,
  description:
    "Oldindan to'lovsiz buyurtma. Mahsulotni ko'rib, keyin to'laysiz. O'zbekiston bo'ylab yetkazib beramiz.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1a5cf0",
};

const THEME_INIT_SCRIPT = `!(function(d){var e=d.documentElement,s=null;e.className+=" js";try{s=localStorage.getItem("ansor_theme")}catch(x){}var k=s?s==="dark":!!(window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches);e.setAttribute("data-theme",k?"dark":"light");var m=d.querySelector('meta[name="theme-color"]');m&&m.setAttribute("content",k?"#082050":"#1a5cf0")})(document);`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uz" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
