"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Clock, Wallet, Coins } from "lucide-react";
import { getRecents, type Recent } from "@/lib/client/device";
import Avatar from "./Avatar";

function Col({ title, list, icon }: { title: string; list: Recent[]; icon: React.ReactNode }) {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-3 eyebrow">
        {icon} {title}
      </div>
      {list.length === 0 ? (
        <p className="text-sm text-faint">Nothing yet. Your recent checks appear here.</p>
      ) : (
        <ul className="divide-y divide-line/60">
          {list.map((r) => (
            <li key={r.address}>
              <Link href={`/${r.kind}/${r.address}`} className="flex items-center gap-3 py-2.5 hover:opacity-80">
                <Avatar address={r.address} size={34} kind={r.kind} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate">{r.label ?? "Unclassified"}</p>
                  <p className="text-xs text-faint font-mono truncate">
                    {r.address.slice(0, 6)}...{r.address.slice(-6)}
                    {r.sub ? ` · ${r.sub}` : ""}
                  </p>
                </div>
                <Clock className="size-3.5 text-faint" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Recents() {
  const [items, setItems] = useState<Recent[]>([]);
  useEffect(() => {
    const load = () => setItems(getRecents());
    load();
    window.addEventListener("persona:recents", load);
    return () => window.removeEventListener("persona:recents", load);
  }, []);
  const wallets = items.filter((i) => i.kind === "wallet").slice(0, 5);
  const tokens = items.filter((i) => i.kind === "token").slice(0, 5);
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <Col title="Recently analyzed wallets" list={wallets} icon={<Wallet className="size-4 text-accent" />} />
      <Col title="Recently analyzed tokens" list={tokens} icon={<Coins className="size-4 text-accent" />} />
    </div>
  );
}
