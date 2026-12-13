import Attribution from "./Attribution";

export default function Footer() {
  return (
    <footer className="border-t border-line/60 mt-16">
      <div className="mx-auto max-w-5xl px-4 py-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between text-xs text-faint">
        <div className="max-w-xl space-y-2">
          <p>
            PERSONA describes observed onchain behaviour and calculated estimates. It is not financial advice. Nothing here guarantees that a
            wallet will buy a token or that copying a wallet will be profitable. No token is ever &quot;safe&quot;.
          </p>
          <p>Built on Solana for the CoinGecko Solana Long Tail Hackathon.</p>
        </div>
        <Attribution />
      </div>
    </footer>
  );
}
