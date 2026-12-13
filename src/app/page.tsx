import Link from "next/link";
import Logo from "@/components/Logo";
import NetworkVisual from "@/components/NetworkVisual";
import ExploreButton from "@/components/ExploreButton";
import { ThemeToggle } from "@/components/ThemeToggle";

export const metadata = { title: { absolute: "Meet PERSONA" } };

export default function WelcomePage() {
  return (
    <div className="relative min-h-dvh overflow-hidden flex flex-col">
      {/* Ambient light */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[500px] rounded-full bg-accent/[0.07] blur-3xl" />

      <header className="relative z-10 mx-auto w-full max-w-6xl px-5 sm:px-8 pt-6 flex items-center justify-between">
        <Logo />
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link href="/home" className="text-sm text-muted hover:text-ink transition">
            Skip intro
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex-1 mx-auto w-full max-w-6xl px-5 sm:px-8 grid items-center gap-10 py-10 lg:grid-cols-[1.05fr_1fr] lg:gap-6">
        <section className="text-center lg:text-left fade-up order-2 lg:order-1">
          <p className="eyebrow flex items-center justify-center lg:justify-start gap-2">
            <span className="size-1.5 rounded-full bg-accent pulse-dot" /> Solana wallet intelligence
          </p>
          <h1 className="font-display text-[64px] sm:text-[96px] lg:text-[112px] leading-[0.9] tracking-tight mt-5">
            Meet <em className="text-accent">PERSONA.</em>
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-ink/80 leading-relaxed max-w-xl mx-auto lg:mx-0">
            Every wallet has a personality. Discover interesting Solana wallets, understand token activity, compare traders and predict which tokens a wallet might buy.
          </p>
          <div className="mt-9 flex flex-col items-center lg:items-start gap-4">
            <ExploreButton />
            <p className="text-sm text-muted">No crypto expertise required. Just search, discover and understand.</p>
          </div>
        </section>

        <section className="order-1 lg:order-2 fade-up" aria-hidden>
          <NetworkVisual />
        </section>
      </main>
    </div>
  );
}
