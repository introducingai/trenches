import Link from "next/link";
import { ArcadeLink } from "@/components/ui/arcade-button";

const collage = [
  "/assets/memes/meme-trollface.png",
  "/assets/chain-goblin-starter-pack/crypto-marks/bitcoin.png",
  "/assets/memes/meme-wojak.png",
  "/assets/chain-goblin-starter-pack/crypto-marks/solana.png",
];

export default function HomePage() {
  return (
    <main className="mx-auto max-w-7xl px-3 pb-16 pt-4 sm:px-6 sm:pt-8">
      <section className="site-shell relative overflow-hidden rounded-[30px] border border-white/10 bg-[#27251f] px-5 pb-7 pt-8 shadow-[0_30px_100px_rgba(0,0,0,.38)] sm:px-10 sm:py-12 lg:grid lg:grid-cols-[1.08fr_.92fr] lg:items-center lg:gap-10">
        <div className="relative z-10">
          <p className="mb-4 inline-flex rotate-[-1deg] rounded-full bg-[#eab183] px-3 py-1.5 text-[10px] font-black uppercase tracking-[.16em] text-[#181715]">
            Private meme battles · 4 players
          </p>
          <h1 className="max-w-3xl text-[clamp(3.1rem,13vw,7.4rem)] font-black uppercase leading-[.82] tracking-[-.075em] text-[#fff7e8]">
            Make it <span className="text-[#cb9973]">weird.</span><br />Make it win.
          </h1>
          <p className="mt-6 max-w-xl text-sm font-semibold leading-relaxed text-white/60 sm:text-base">
            One shared image kit. Three minutes to cut, caption and remix. Then everybody votes blind.
          </p>
          <div className="mt-7 grid gap-3 sm:flex">
            <ArcadeLink className="w-full sm:w-auto" href="/create">Create private room</ArcadeLink>
            <ArcadeLink className="w-full sm:w-auto" href="/play" variant="secondary">Join with a code</ArcadeLink>
          </div>
          <Link className="mt-5 inline-flex text-xs font-black uppercase tracking-[.14em] text-white/45 underline decoration-[#cb9973] underline-offset-4 hover:text-white" href="/editor-lab">
            Test the creation editor →
          </Link>
        </div>

        <div className="relative mx-auto mt-10 aspect-square w-full max-w-[470px] lg:mt-0">
          <div className="absolute inset-[7%] rotate-3 rounded-[28px] bg-[#fff7e8] shadow-[12px_14px_0_#cb9973]">
            <div className="absolute inset-4 rounded-[20px] border-2 border-dashed border-[#181715]/15" />
          </div>
          {collage.map((src, index) => (
            <div
              className={`absolute grid aspect-square w-[38%] place-items-center overflow-hidden rounded-[22px] border-2 border-[#181715] bg-[#fff7e8] p-2 shadow-[5px_6px_0_#181715] ${[
                "left-[4%] top-[4%] -rotate-6",
                "right-[4%] top-[15%] rotate-6",
                "bottom-[5%] left-[13%] rotate-3",
                "bottom-[2%] right-[7%] -rotate-4",
              ][index]}`}
              key={src}
            >
              <img alt="" className="h-full w-full object-contain" src={src} />
            </div>
          ))}
          <div className="absolute left-1/2 top-1/2 z-10 w-[70%] -translate-x-1/2 -translate-y-1/2 rotate-[-3deg] rounded-[16px] bg-[#eab183] px-5 py-4 text-center text-xl font-black uppercase tracking-[-.04em] text-[#181715] shadow-[5px_6px_0_#181715] sm:text-2xl">
            Same kit.<br />Different damage.
          </div>
        </div>
      </section>

      <section className="mt-4 grid gap-3 sm:grid-cols-3">
        {[
          ["01", "Share the URL", "Friends join from any browser. No account setup."],
          ["02", "Make under pressure", "Use the same faces, objects and reactions."],
          ["03", "Vote blind", "Award medals, reveal the winner, run it back."],
        ].map(([number, title, text]) => (
          <article className="site-shell relative rounded-[24px] border border-white/10 bg-[#27251f]/90 p-5" key={number}>
            <span className="text-xs font-black text-[#eab183]">{number}</span>
            <h2 className="mt-4 text-xl font-black uppercase tracking-[-.03em] text-[#fff7e8]">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/50">{text}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
