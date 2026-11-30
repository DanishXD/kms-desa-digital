import type { Metadata } from "next";
import { Instrument_Serif, Outfit } from "next/font/google";
import "./globals.css";
import { auth } from "@/auth";
import { isDbMode } from "@/server/store";
import { Footer } from "@/components/layout";
import { Navbar } from "@/components/navbar";
import type { SessionState } from "@/components/navbar";
import { ChatFab } from "@/components/chat-fab";
import { siteUrl } from "@/lib/site";

const sans = Outfit({ subsets: ["latin"], variable: "--font-outfit", display: "swap" });
const display = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-instrument", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "KMS Desa Digital Indonesia - Solusi Inovasi Desa", template: "%s | KMS Desa Digital" },
  description: "Knowledge Management System Desa Digital Indonesia. Platform berbagi inovasi, potensi, dan teknologi untuk memajukan desa Nusantara.",
  keywords: ["KMS Desa Digital", "Inovasi Desa", "Smart Village", "Desa Digital Indonesia"],
  openGraph: { title: "KMS Desa Digital Indonesia", description: "Platform berbagi inovasi dan teknologi untuk memajukan desa di Nusantara.", locale: "id_ID", type: "website" },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth().catch(() => null);
  const user = (session?.user ?? {}) as Record<string, unknown>;
  const initial: SessionState = {
    authenticated: !!session?.user,
    name: typeof user.name === "string" ? user.name : null,
    role: (typeof user.role === "string" ? user.role : null) as SessionState["role"],
  };
  return (
    <html lang="id" className={`${sans.variable} ${display.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <a href="#konten" className="sr-only focus:not-sr-only focus:absolute focus:bg-white focus:p-2">Lewati ke konten</a>
        <Navbar initial={initial} dbMode={isDbMode()} />
        <main id="konten" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">{children}</main>
        <Footer />
        <ChatFab />
      </body>
    </html>
  );
}
