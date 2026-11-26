"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LanguageSwitcher } from "@/components/language-provider";
import { DevnetWalletStatus } from "@/components/devnet-wallet-status";

export function SiteNav() {
  const pathname = usePathname();
  if (pathname.startsWith("/surgery/embed")) return null;
  const universe = (<div className="universe-bar"><div className="universe-inner"><a className="universe-brand" href="https://the-trenches-field-rehearsal.z3c4.chatgpt.site/"><span className="universe-mark" aria-hidden="true"></span>The Trenches</a><nav className="universe-links" aria-label="The Trenches"><a href="https://the-trenches-field-rehearsal.z3c4.chatgpt.site/">Field</a><a href="https://the-trenches-field-rehearsal.z3c4.chatgpt.site/surgery" aria-current="page">Cut Room</a><a href="https://the-trenches-field-rehearsal.z3c4.chatgpt.site/characters">Characters</a><a href="https://the-trenches-field-rehearsal.z3c4.chatgpt.site/atlas">Field atlas</a><a href="https://the-trenches-field-rehearsal.z3c4.chatgpt.site/#archive">Archive</a></nav><span className="universe-credit">A work by Mr G</span></div></div>);
  if (pathname.startsWith("/battle/") || pathname.startsWith("/editor-lab")) return universe;

  const items = [
    { href: "/play", label: "Join" },
    { href: "/create", label: "+ Room" },
    { href: "/editor-lab", label: "Editor" },
    { href: "/onchain", label: "SOL" },
  ];

  return (
    <>{universe}<header className="sticky top-0 z-40 border-b border-white/10 bg-[#181715]/90 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-3 sm:px-6">
        <Link href="/" className="mr-auto flex items-center gap-2 text-[13px] font-black uppercase tracking-[-.02em] text-bone sm:text-base">
          <span className="grid size-8 rotate-[-5deg] place-items-center rounded-[10px] bg-[#eab183] text-base text-[#181715] shadow-[3px_3px_0_#cb9973]">✂</span>
          <span>The Cut Room</span>
        </Link>
        <div className="flex items-center gap-1 rounded-[15px] border border-white/10 bg-white/[.04] p-1 text-[10px] font-black uppercase sm:text-xs">
          {items.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return <Link className={`rounded-[10px] px-2.5 py-2 transition sm:px-3 ${active ? "bg-[#eab183] text-[#181715]" : "text-white/60 hover:bg-white/[.06] hover:text-white"}`} href={item.href} key={item.href}>{item.label}</Link>;
          })}
        </div>
        <DevnetWalletStatus compact />
        <LanguageSwitcher compact />
      </nav>
    </header></>
  );
}
