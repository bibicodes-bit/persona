import Attribution from "./Attribution";

export default function Footer() {
  return (
    <footer className="border-t border-line/60 mt-16">
      <div className="mx-auto max-w-5xl px-4 py-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-faint">
        <details className="group/about">
          <summary className="cursor-pointer list-none hover:text-ink [&::-webkit-details-marker]:hidden">
            Not financial advice · <span className="underline decoration-dotted">About this data</span>
          </summary>
          <p className="mt-2 max-w-xl leading-relaxed">
            PERSONA describes observed onchain behaviour and calculated estimates. Nothing here guarantees that a wallet will buy a token or that copying a
            wallet will be profitable. No token is ever &quot;safe&quot;. Built on Solana for the CoinGecko Solana Long Tail Hackathon.
          </p>
        </details>
        <Attribution compact />
      </div>
    </footer>
  );
}
