"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Bell, Compass, Home, Activity, Star, UserRound, GitCompare, CircleQuestionMark } from "lucide-react";
import Logo from "./Logo";
import Footer from "./Footer";
import Avatar from "./Avatar";
import { useAlerts } from "./AlertsProvider";
import { ThemeToggle } from "./ThemeToggle";
import { markPredictSeen, useMe, usePredictSeen } from "@/lib/client/local";

const WalletButton = dynamic(() => import("./WalletButton"), { ssr: false });

const PREDICT = { href: "/match", label: "Predict", icon: CircleQuestionMark };

/** Desktop sidebar: every destination, Predict included. */
const SIDEBAR = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/discover", label: "Discover", icon: Compass },
  PREDICT,
  { href: "/activity", label: "Activity", icon: Activity },
  { href: "/watchlist", label: "Watchlist", icon: Star },
  { href: "/profile", label: "Profile", icon: UserRound },
];

/** Phone bottom bar: Predict sits in the centre; Profile lives on the top-bar avatar. */
const BOTTOM = [SIDEBAR[0], SIDEBAR[1], PREDICT, SIDEBAR[3], SIDEBAR[4]];

const TOOLS = [{ href: "/compare", label: "Wallet vs wallet", icon: GitCompare }];

function active(path: string, href: string) {
  if (href === "/home") return path === "/home";
  if (href === "/watchlist") return path.startsWith("/watchlist") || path.startsWith("/alerts");
  return path.startsWith(href);
}

function ProfileAvatar() {
  const me = useMe();
  return (
    <Link href="/profile" aria-label="Profile" className="lg:hidden rounded-xl ring-1 ring-line hover:ring-accent/60 transition">
      {me ? (
        <Avatar address={me} size={36} />
      ) : (
        <span className="size-9 grid place-items-center rounded-xl bg-surface-2">
          <UserRound className="size-4" />
        </span>
      )}
    </Link>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { state } = useAlerts();
  const unread = state?.unread ?? 0;
  const predictSeen = usePredictSeen();

  useEffect(() => {
    if (path.startsWith("/match")) markPredictSeen();
  }, [path]);

  // The welcome page and feature intro are full-screen, without app navigation.
  if (path === "/" || path === "/intro") return <>{children}</>;

  return (
    <div className="min-h-dvh lg:pl-64">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col border-r border-line bg-bg px-4 py-6 z-40">
        <Link href="/home" className="px-2" aria-label="PERSONA home">
          <Logo />
        </Link>
        <nav className="mt-8 flex flex-col gap-1">
          {SIDEBAR.map((n) => {
            const on = active(path, n.href);
            return (
              <Link key={n.href} href={n.href} className={`flex items-center gap-3 rounded-2xl px-3 h-11 text-[15px] transition ${on ? "bg-surface-2 text-ink" : "text-muted hover:text-ink hover:bg-surface"}`}>
                <n.icon className={`size-[18px] ${on ? "text-accent" : ""}`} />
                {n.label}
                {n.href === "/watchlist" && unread > 0 && <span className="ml-auto min-w-5 h-5 px-1.5 rounded-full bg-accent text-on-accent text-[11px] font-bold grid place-items-center">{unread > 99 ? "99+" : unread}</span>}
                {n.href === PREDICT.href && !predictSeen && <span className="ml-auto h-5 px-2 rounded-full bg-accent text-on-accent text-[10px] font-bold grid place-items-center">NEW</span>}
              </Link>
            );
          })}
        </nav>
        <p className="eyebrow px-3 mt-8 mb-2">Tools</p>
        <nav className="flex flex-col gap-1">
          {TOOLS.map((n) => {
            const on = active(path, n.href);
            return (
              <Link key={n.href} href={n.href} className={`flex items-center gap-3 rounded-2xl px-3 h-10 text-sm transition ${on ? "bg-surface-2 text-ink" : "text-muted hover:text-ink hover:bg-surface"}`}>
                <n.icon className={`size-4 ${on ? "text-accent" : ""}`} />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto">
          <WalletButton />
        </div>
      </aside>

      {/* Top bar */}
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-bg/75 border-b border-line/70">
        <div className="mx-auto max-w-5xl px-4 h-14 flex items-center gap-3">
          <Link href="/home" className="lg:hidden" aria-label="PERSONA home">
            <Logo />
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/watchlist?tab=inbox"
              aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
              className="relative size-9 grid place-items-center rounded-full bg-surface-2 border border-line hover:bg-surface-3"
            >
              <Bell className="size-4" />
              {unread > 0 && <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-accent text-on-accent text-[11px] font-bold grid place-items-center">{unread > 99 ? "99+" : unread}</span>}
            </Link>
            <ProfileAvatar />
          </div>
        </div>
      </header>

      <main className="pb-28 lg:pb-0">{children}</main>
      <div className="pb-24 lg:pb-0">
        <Footer />
      </div>

      {/* Phone bottom navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-line bg-bg/90 backdrop-blur-xl safe-bottom" aria-label="Main">
        <div className="grid grid-cols-5 h-16">
          {BOTTOM.map((n) => {
            const on = active(path, n.href);
            if (n.href === PREDICT.href)
              return (
                <Link key={n.href} href={n.href} aria-label="PERSONA Predict" className="flex flex-col items-center justify-end pb-2 gap-1 text-[10.5px]">
                  <span
                    className={`-mt-7 size-14 rounded-full grid place-items-center bg-accent text-on-accent ring-[5px] ring-bg transition ${on ? "scale-105" : "hover:scale-105"} shadow-[0_8px_24px_-8px_rgba(200,255,46,0.6)]`}
                  >
                    <CircleQuestionMark className="size-6" />
                  </span>
                  <span className={on ? "text-ink font-semibold" : "text-muted"}>Predict</span>
                </Link>
              );
            return (
              <Link key={n.href} href={n.href} className={`relative flex flex-col items-center justify-center gap-1 text-[10.5px] ${on ? "text-ink" : "text-faint"}`}>
                <n.icon className={`size-5 ${on ? "text-accent" : ""}`} />
                {n.label}
                {n.href === "/watchlist" && unread > 0 && <span className="absolute top-2 left-1/2 ml-2 size-2 rounded-full bg-accent" />}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
