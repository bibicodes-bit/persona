import Link from "next/link";
import { Crosshair, Repeat, Gem, Flame, Newspaper, Layers, Hand, Bot } from "lucide-react";
import { SectionHeader } from "./social";

const ARCHETYPES = [
  { name: "The Sniper", desc: "Gets in within hours of launch.", icon: Crosshair },
  { name: "The Flipper", desc: "In and out, many times a day.", icon: Repeat },
  { name: "Diamond Hands", desc: "Holds for days or weeks.", icon: Gem },
  { name: "The Degen", desc: "Lives in thin, high-risk tokens.", icon: Flame },
  { name: "The Narrative Chaser", desc: "Hops between trending coins.", icon: Newspaper },
  { name: "The Accumulator", desc: "Builds positions buy by buy.", icon: Layers },
  { name: "The Paper Hands", desc: "Exits quickly.", icon: Hand },
  { name: "The Bot", desc: "Trades at machine speed.", icon: Bot },
];

/** The wallet personality archetypes, shown on Home and Discover. */
export default function PersonalityGallery({ className = "", checkLink = false }: { className?: string; checkLink?: boolean }) {
  return (
    <section className={className}>
      <SectionHeader
        eyebrow="Archetypes"
        title="Wallet personalities"
        sub={
          <>
            PERSONA assigns a personality only when a wallet&apos;s real trades support it.
            {checkLink && (
              <>
                {" "}
                <Link href="/wallet" className="text-accent font-semibold hover:underline underline-offset-4">
                  Check wallet personality
                </Link>{" "}
                to know if they are worth copy trading.
              </>
            )}
          </>
        }
      />
      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-4">
        {ARCHETYPES.map((p) => (
          <div key={p.name} className="card p-4 shrink-0 w-44 sm:w-auto">
            <p.icon className="size-5 text-accent" />
            <p className="font-display text-xl mt-3 leading-tight">{p.name}</p>
            <p className="text-xs text-muted mt-1">{p.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
