import { ArrowDownLeft, ArrowUpRight, Flag, Hourglass, TrendingDown, TrendingUp, Zap, ExternalLink } from "lucide-react";
import Link from "next/link";
import type { TimelineEvent } from "@/lib/types";
import { dateTime } from "@/lib/format";

const ICON = {
  first: { i: Flag, c: "text-accent bg-accent/15" },
  biggest_buy: { i: ArrowDownLeft, c: "text-good bg-good/15" },
  biggest_sell: { i: ArrowUpRight, c: "text-warn bg-warn/15" },
  win: { i: TrendingUp, c: "text-good bg-good/15" },
  loss: { i: TrendingDown, c: "text-bad bg-bad/15" },
  long_hold: { i: Hourglass, c: "text-accent bg-accent/15" },
  intense: { i: Zap, c: "text-warn bg-warn/15" },
};

export default function Timeline({ events }: { events: TimelineEvent[] }) {
  if (!events.length) return <p className="text-sm text-faint">No verifiable events in the analysis window.</p>;
  return (
    <ol className="relative ml-4 border-l border-line">
      {events.map((e, i) => {
        const { i: Icon, c } = ICON[e.type];
        return (
          <li key={i} className="ml-6 pb-5 last:pb-0">
            <span className={`absolute -left-4 grid place-items-center size-8 rounded-full ring-4 ring-surface ${c}`}>
              <Icon className="size-4" />
            </span>
            <p className="text-xs text-faint">{dateTime(e.timestamp)}</p>
            <p className="text-sm font-semibold mt-0.5">
              {e.token ? (
                <Link href={`/token/${e.token.address}`} className="hover:underline">
                  {e.title}
                </Link>
              ) : (
                e.title
              )}
            </p>
            <p className="text-sm text-muted">
              {e.detail}{" "}
              {e.txHash && (
                <a href={`https://solscan.io/tx/${e.txHash}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-xs text-accent hover:underline">
                  tx <ExternalLink className="size-3" />
                </a>
              )}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
