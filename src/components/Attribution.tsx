export default function Attribution({ compact = false }: { compact?: boolean }) {
  return (
    <p className={`text-faint ${compact ? "text-[11px]" : "text-xs"}`}>
      On-chain data provided by{" "}
      <a href="https://www.geckoterminal.com?utm_source=persona&utm_medium=referral" target="_blank" rel="noreferrer" className="text-muted underline decoration-dotted hover:text-ink">
        GeckoTerminal
      </a>{" "}
      · Powered by{" "}
      <a href="https://www.coingecko.com/en/api/?utm_source=persona&utm_medium=referral" target="_blank" rel="noreferrer" className="text-muted underline decoration-dotted hover:text-ink">
        CoinGecko API
      </a>
    </p>
  );
}
