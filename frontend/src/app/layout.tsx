import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Auto-Narration & Voice AI Travel Guide",
  description: "Hệ thống thuyết minh tự động rảnh tay & Trợ lý du lịch Voice AI đa ngôn ngữ",
  manifest: "/manifest.json",
  icons: {
    icon: "/favicon.ico",
  },
  openGraph: {
    images: [{ url: "/icon-512.png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7f4ec",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" data-type="software" data-radius="soft" data-buttons="solid|pill|tonal|arrow" data-motion data-scroll-behavior="smooth">
      <head>
        <meta name="page-type" content="software" />
        <meta name="site-kind" content="software" />
        <link rel="preload" href="/fonts/be-vietnam-pro-vi-400.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/be-vietnam-pro-vi-600.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/lora-vi-600.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="stylesheet" href="/vendor/leaflet.css" />
        <link rel="stylesheet" href="/vendor/leaflet-markercluster-default.css" />
      </head>
      <body className="antialiased min-h-screen flex flex-col font-sans text-slate-900">
        {children}
      </body>
    </html>
  );
}
