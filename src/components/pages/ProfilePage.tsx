"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { UserRound, Star, Bell, Coins, LogOut, PlayCircle, Palette, Wallet } from "lucide-react";
import { setSavedMe, useSavedMe } from "@/lib/client/local";
import { ThemeSwitch } from "../ThemeToggle";
import WalletReport from "../reports/WalletReport";
import { useAlerts } from "../AlertsProvider";

const WalletButton = dynamic(() => import("../WalletButton"), { ssr: false });
const isAddr = (s: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s.trim());

export default function ProfilePage() {
  const { publicKey } = useWallet();
  const { state } = useAlerts();
  const saved = useSavedMe();
  const [input, setInput] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const me = publicKey?.toBase58() ?? saved;
  const following = state?.watches.filter((w) => w.kind === "wallet").length ?? 0;
  const watching = state?.watches.filter((w) => w.kind === "token").length ?? 0;

  return (
    <div>
      <div className="mx-auto max-w-5xl px-4 pt-10">
        <p className="eyebrow">Profile</p>
        <h1 className="font-display text-5xl leading-none mt-2">{me ? "Your trading persona." : "Who are you onchain?"}</h1>
        <div className="grid grid-cols-3 gap-2 sm:gap-3 mt-6 max-w-xl">
          <Link href="/watchlist?tab=following" className="card card-hover p-3 sm:p-4">
            <UserRound className="size-4 text-accent" />
            <p className="text-2xl font-semibold mt-2">{following}</p>
            <p className="text-xs text-muted">Following</p>
          </Link>
          <Link href="/watchlist?tab=following" className="card card-hover p-3 sm:p-4">
            <Coins className="size-4 text-accent" />
            <p className="text-2xl font-semibold mt-2">{watching}</p>
            <p className="text-xs text-muted">Tokens watched</p>
          </Link>
          <Link href="/watchlist?tab=inbox" className="card card-hover p-3 sm:p-4">
            <Bell className="size-4 text-accent" />
            <p className="text-2xl font-semibold mt-2">{state?.unread ?? 0}</p>
            <p className="text-xs text-muted">Unread alerts</p>
          </Link>
        </div>
        <div className="card p-5 mt-3 max-w-xl divide-y divide-line/70">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <div className="flex items-center gap-3">
              <Wallet className="size-4 text-accent" />
              <div>
                <p className="text-sm font-semibold">Solana wallet</p>
                <p className="text-xs text-muted">Optional. Read-only, never asks you to sign.</p>
              </div>
            </div>
            <WalletButton />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="flex items-center gap-3">
              <Palette className="size-4 text-accent" />
              <div>
                <p className="text-sm font-semibold">Appearance</p>
                <p className="text-xs text-muted">Choose dark or light mode.</p>
              </div>
            </div>
            <ThemeSwitch />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
            <div className="flex items-center gap-3">
              <PlayCircle className="size-4 text-accent" />
              <div>
                <p className="text-sm font-semibold">PERSONA intro</p>
                <p className="text-xs text-muted">A one-minute tour of what PERSONA can do.</p>
              </div>
            </div>
            <Link href="/intro" className="h-9 px-4 rounded-full bg-surface-2 border border-line hover:border-accent/50 text-sm font-semibold inline-flex items-center">
              Watch intro again
            </Link>
          </div>
        </div>
        {!me && (
          <div className="card glow p-6 mt-6 max-w-xl">
            <p className="font-display text-3xl leading-tight">See your own wallet the way others see it.</p>
            <p className="text-sm text-muted mt-2">Connect your Solana wallet above, or paste your address here. PERSONA works without connecting.</p>
            <form
              className="flex gap-2 mt-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!isAddr(input)) return setErr("That does not look like a Solana wallet address.");
                setSavedMe(input.trim());
              }}
            >
              <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Or paste your wallet address" spellCheck={false} className="flex-1 min-w-0 h-11 rounded-full bg-surface-2 border border-line px-4 text-sm font-mono outline-none focus:border-accent/60 placeholder:font-sans placeholder:text-faint" />
              <button className="h-11 px-4 rounded-full bg-accent text-on-accent text-sm font-semibold">Use</button>
            </form>
            {err && <p className="text-xs text-bad mt-2">{err}</p>}
          </div>
        )}
        {me && !publicKey && (
          <button
            onClick={() => {
              setSavedMe(null);
            }}
            className="mt-4 text-xs text-muted hover:text-ink inline-flex items-center gap-1"
          >
            <LogOut className="size-3.5" /> Use a different address
          </button>
        )}
        {!me && (
          <p className="text-xs text-faint mt-6 flex items-center gap-1.5">
            <Star className="size-3.5" /> Your follows and alerts are saved on this device.
          </p>
        )}
      </div>
      {me && <WalletReport key={me} address={me} />}
    </div>
  );
}
