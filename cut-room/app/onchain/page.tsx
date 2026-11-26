import { SolanaDevnetPanel } from "@/components/onchain/solana-devnet-panel";

const milestones = [
  ["01", "Round receipt", "Hash the final canvas, prompt, kit and winning ballot into one canonical round record."],
  ["02", "Player signature", "Let each wallet sign its own participation proof without giving the app custody."],
  ["03", "Artifact mint", "Mint only winning or community-selected memes after the game flow is stable."],
];

export default function OnchainPage() {
  return (
    <main className="mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-10">
      <section className="site-shell relative mb-4 overflow-hidden rounded-[30px] border border-white/10 bg-[#27251f] p-6 sm:p-9">
        <div className="absolute -right-20 -top-20 size-72 rounded-full bg-[#cb9973]/15 blur-3xl" />
        <p className="relative text-[10px] font-black uppercase tracking-[.22em] text-[#eab183]">Onchain laboratory · no mainnet funds</p>
        <h1 className="relative mt-4 max-w-4xl text-5xl font-black uppercase leading-[.88] tracking-[-.06em] text-bone sm:text-7xl">Test culture<br /><span className="text-[#cb9973]">without risking it.</span></h1>
        <p className="relative mt-5 max-w-2xl text-sm leading-relaxed text-white/55 sm:text-base">Every browser now receives a persistent native devnet wallet. Fund it with test SOL, enter a two-to-four player wager room, and follow deposits and settlement through Solana Explorer. Mainnet remains disabled.</p>
      </section>

      <SolanaDevnetPanel />

      <section className="mt-4 grid gap-3 md:grid-cols-3">
        {milestones.map(([number, title, text]) => (
          <article className="site-shell relative rounded-[24px] border border-white/10 bg-[#27251f]/90 p-5" key={number}>
            <span className="text-xs font-black text-[#eab183]">{number}</span>
            <h2 className="mt-4 text-xl font-black uppercase tracking-[-.03em] text-bone">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/50">{text}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
