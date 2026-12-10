import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";

import "./globals.css";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "TopupStore | Top Up Game Aman", template: "%s | TopupStore" },
  description: "Top up game cepat, aman, dan transparan dengan harga terverifikasi.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="flex min-h-screen flex-col">
        <Suspense fallback={<div className="h-[73px] border-b border-slate-200/80 bg-white/85" />}>
          <SiteHeader />
        </Suspense>
        <main className="flex-1">{children}</main>
        <Suspense fallback={null}><SiteFooter /></Suspense>
      </body>
    </html>
  );
}
