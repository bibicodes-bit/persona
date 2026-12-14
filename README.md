# PERSONA

**The people behind the trades.**

**Live app:** https://persona-bibi.vercel.app

**Demo video (under 3 min):** https://youtu.be/6Rn31ie-ZoE · script in [docs/DEMO.md](docs/DEMO.md)

PERSONA is a social discovery network for Solana wallet intelligence. Discover wallets worth watching, understand the behaviour behind every move, and follow the activity that matters. Paste a wallet and PERSONA tells you what kind of trader it is and whether it's worth following. Paste a token and you get a plain-English risk read. Paste both and PERSONA tells you **how likely that wallet is to buy that token**, and explains why.

> Every wallet has a personality. Every token has a personality. PERSONA tells you whether they match.

Built for the **CoinGecko Solana Long Tail Hackathon** (Consumer Apps track). All analysis runs on live data from the CoinGecko API (onchain / GeckoTerminal endpoints) for the `solana` network.

**New project.** PERSONA is not an existing product: everything in this repo was built from scratch during the hackathon, in December 2026.

| Home | Discover |
| --- | --- |
| ![Home](docs/screenshots/home.jpg) | ![Discover](docs/screenshots/discover.jpg) |
| **Wallet profile** | **Will this wallet buy this token?** |
| ![Wallet profile](docs/screenshots/wallet-profile.jpg) | ![Will it buy](docs/screenshots/will-it-buy.jpg) |

---

## The problem

Memecoin traders follow "smart wallets" and chase new tokens, but the tools they have are trading terminals full of charts and raw transaction lists. A normal person can't answer simple questions with them:

- Is this wallet actually good, or did it get lucky once?
- Is this token interesting, or is it a trap?
- The wallet I follow, would it buy the token I'm looking at?

## The solution

PERSONA turns raw onchain history into clear answers:

1. **Check a wallet.** You get its trading personality (THE SNIPER, THE FLIPPER, DIAMOND HANDS and so on), a verdict on whether it's worth following, PnL, an activity timeline and current holdings.
2. **Check a token.** You get its token personality (EARLY GEM, WHALE PLAYGROUND, FAST BURNER and so on), a risk rating, and three lists: what looks good, what looks concerning, and what to check before buying.
3. **Will this wallet buy this token?** (**PERSONA Predict**). You get a verdict (LIKELY TO BUY / MAY BUY / UNLIKELY TO BUY / NOT ENOUGH INFORMATION). Where the data supports it, you also get a back-tested buy likelihood, along with reasons for and against and what to expect if the wallet buys.
4. **Wallet vs wallet.** See which of two wallets is the better trader to follow, scored on more than PnL alone.
5. **PERSONA Alerts.** Watch any wallet or token. You get an in-app inbox, unread badges and browser notifications when the wallet buys a new token, makes a big trade, or when the token's liquidity, price, selling pressure or holder concentration changes.
6. **Shareable cards.** Every report has a branded card you can download as a PNG or share on X.

## Navigation

Visitors land on a minimal welcome page (`/`, "Meet PERSONA."). EXPLORE PERSONA opens a six-slide feature intro (`/intro`: Discover, wallet personalities, token check, PERSONA Predict, wallet vs wallet, follow and alerts) that can be skipped at any time, then the app. The intro shows once per device; Profile has "Watch intro again". Profile also has an Appearance setting (dark or light), and a sun/moon toggle sits in the top bar. Inside the app there are five destinations: a bottom bar on phones and tablets, and a sidebar on desktop.

- **Home** (`/home`). Universal wallet/token search, the "Will it buy?" check, your watchlist, recent intelligence alerts, trending wallets, notable moves, trending tokens and recently analysed tokens.
- **Discover.** *Trending wallets* (most volume through trending tokens in 24h), *Interesting wallets* (large trades in several trending tokens at once), notable moves and trending tokens. Every wallet here comes from real trades of $500+ on the tokens trending on Solana right now (CoinGecko trending pools + token trades). Wallets with 60+ large trades in 24h get a "high frequency" tag.
- **Activity.** A feed of real onchain activity: swaps by wallets you follow ("bought", "added to its position", "sold"), large trades ($2K+) in tokens you watch, PERSONA insights such as behaviour or risk changes, and the biggest market moves. Each item shows who, what, when, a Solscan transaction link and an Investigate button.
- **Watchlist.** Followed wallets and watched tokens, the notification inbox with unread badges, and alert settings.
- **Profile.** Connect a Solana wallet (read-only) or paste your address to see your own trading persona. Also shows your follow and alert counts.

Wallet pages are social profiles: identicon avatar, personality as the name, address handle, FOLLOW WALLET, portfolio, PnL, win rate, trading style, favourite token categories, 30-day activity, recent buys and sells, holdings, history timeline and PERSONA's assessment. Token pages show identity, price, market cap, volume, liquidity, holders, whale activity (trades of $1K+), price chart, personality, risk and WATCH TOKEN.

## Main features

- One search box that detects wallets vs token mints automatically (Solana RPC account owner check, with CoinGecko as a fallback). It also accepts pasted Solscan, DexScreener and pump.fun links.
- Wallet personalities: SNIPER, FLIPPER, DIAMOND HANDS, DEGEN, NARRATIVE CHASER, ACCUMULATOR, PAPER HANDS, plus **BOT** detection. Automated MEV and arbitrage wallets are flagged as not copyable by hand.
- Wallet verdicts: WORTH WATCHING / INTERESTING BUT RISKY / PROCEED WITH CAUTION / INSUFFICIENT DATA.
- Token personalities: EARLY GEM, WHALE PLAYGROUND, COMMUNITY DRIVEN, FAST BURNER, STEALTH ACCUMULATION, LIQUIDITY TRAP, DISTRIBUTION PHASE, ESTABLISHED ASSET.
- Token risk: LOWER OBSERVED RISK / MODERATE / HIGH / EXTREME / INSUFFICIENT DATA, with reasons.
- Activity timeline built from real, dated transactions with Solscan links.
- Optional Solana wallet connection (Wallet Standard: Phantom, Solflare, Backpack and others) for "Check my wallet" and "Use mine". It is never required.
- Mobile-first dark UI. Every score has an explanation.

## Technology stack

- **Next.js 16** (App Router, route handlers) + **TypeScript**
- **Tailwind CSS v4** (charcoal, off-white and electric lime; Instrument Serif editorial headlines), **lucide-react** icons, **Recharts** (one price chart)
- **@solana/wallet-adapter** (React + UI) and Solana JSON-RPC
- **html-to-image** (card PNGs), `next/og` (social preview images)
- **web-push** (optional background push), Upstash Redis REST or a local JSON file for storage
- **Vitest** for engine tests

## Installation

Requirements: Node.js 20+ and a CoinGecko API key (**Analyst plan or above**, because the wallet, holder and trade endpoints need it).

```bash
git clone <this repo>
cd persona
npm install
cp .env.example .env.local     # then put your key in COINGECKO_API_KEY
npm run dev                    # http://localhost:3000
```

Other scripts:

```bash
npm test          # engine unit tests (scoring, calibration, personalities, risk, comparison)
npm run typecheck
npm run lint
npm run build && npm start
```

The repo includes `.npmrc` with `legacy-peer-deps=true`, because the Solana wallet adapter packages have not declared React 19 peer support yet.

Try these real addresses:

- Token (pump.fun memecoin): any token from the "Trending on Solana right now" row on the homepage
- Token (established): `DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263` (BONK)
- Wallet: paste any active trader from a token's top holders list, or use the "Wallet profile" links in the token report

## Environment configuration

| Variable | Required | Purpose |
| --- | --- | --- |
| `COINGECKO_API_KEY` | yes | CoinGecko Pro/Analyst key. Used only on the server and never sent to the browser. |
| `COINGECKO_API_TIER` | no | `pro` (default) or `demo` |
| `SOLANA_RPC_URL` / `NEXT_PUBLIC_SOLANA_RPC_URL` | no | RPC used for address detection and wallet connection (default: public mainnet RPC) |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | no | Persistent watchlists, alert settings and notification history. Without them, `.data/db.json` is used locally. |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | no | Browser push while PERSONA is closed (`npx web-push generate-vapid-keys`) |
| `CRON_SECRET` | no | Protects `/api/cron/check` (background alert checks) |
| `NEXT_PUBLIC_SITE_URL` | no | Public URL used for share links and social images |

Never commit `.env.local`. It is git-ignored.

## How CoinGecko API is used

All CoinGecko calls go through one server-side client (`src/lib/coingecko/client.ts`). It keeps the key on the server and caches responses in memory with per-endpoint TTLs. It de-duplicates identical in-flight requests, throttles to stay under the plan's rate limit, and retries 429/5xx with backoff while respecting `Retry-After`. It follows cursor pagination, validates every response field defensively (missing becomes `null`, never invented), and maps errors to clear user messages.

| Purpose | Endpoint |
| --- | --- |
| Wallet balances and portfolio value | `GET /onchain/wallets/{address}/balances?networks=solana` |
| Wallet PnL (realised, unrealised, per token) | `GET /onchain/wallets/{address}/pnl?networks=solana` |
| Wallet trades (90 days, 30-day windows, cursor pages) | `GET /onchain/networks/solana/wallets/{address}/trades` |
| Token data + top pools (price, mcap, FDV, liquidity, supply, launchpad) | `GET /onchain/networks/solana/tokens/{address}?include=top_pools` |
| Metadata for every token a wallet traded (30 per call) | `GET /onchain/networks/solana/tokens/multi/{addresses}?include=top_pools` |
| Security and holders (mint/freeze authority, honeypot, GT score, holder count, top-10 share) | `GET /onchain/networks/solana/tokens/{address}/info` |
| Top 40 holders | `GET /onchain/networks/solana/tokens/{address}/top_holders` |
| Holder count history (7-day trend) | `GET /onchain/networks/solana/tokens/{address}/holders_chart` |
| Pools, liquidity and buy/sell counts | `GET /onchain/networks/solana/tokens/{address}/pools` |
| Large recent trades (≥ $1K), whale activity, Discover wallets | `GET /onchain/networks/solana/tokens/{address}/trades` |
| 7-day price chart | `GET /onchain/networks/solana/tokens/{address}/ohlcv/hour?aggregate=4` |
| Market comparison set, trending tokens, Discover | `GET /onchain/networks/solana/trending_pools`, `GET /onchain/networks/solana/new_pools` |

CoinGecko data is attributed wherever it is shown ("On-chain data provided by GeckoTerminal · Powered by CoinGecko API"), following the CoinGecko attribution guide.

## How Solana is used

- PERSONA analyses public Solana wallets and SPL token mints, and everything it reads is Solana onchain activity: swaps, balances, holders, pools and launchpads such as pump.fun.
- Wallet vs token detection asks a Solana RPC node for the account's owner program. SPL Token and Token-2022 mints are tokens, and system-owned accounts are wallets.
- Optional **Solana wallet connection** (wallet adapter + Wallet Standard) lets you check your own wallet or plug it into "Will it buy?" in one tap. PERSONA never asks you to sign anything.
- Transaction links point to Solscan.

## How wallet personalities are calculated

From the last 90 days of swaps (`src/lib/analysis/wallet.ts`, `personality.ts`):

- Every swap is split into **buy and sell legs**. Spending SOL, USDC, USDT or LSTs on a token counts as a buy, and the reverse counts as a sell. Token-to-token swaps count as both.
- Per-token positions give the **entry market cap** (entry price × supply), the **entry age** (first buy time minus the token's first pool creation time, and buys before a launchpad token migrated count as early), the **hold time** (first buy to first sell), the number of buys and sells, and the USD in and out.
- Wallet metrics: swaps per active day, quick-exit share (sold within 1 hour), early-entry share (within 24h of launch), median hold, low-liquidity share (tokens under $50K liquidity), memecoin share, accumulation share (3 or more buys with at most 1 sell), launchpad share, and win rate from CoinGecko realised PnL per token.
- Each personality has a 0-100 evidence score made from simple linear ramps on those metrics (for example, SNIPER rises from 15% to 60% early entries). A personality is assigned only if it scores at least 50 and the wallet has at least 8 swaps and 3 buys. Otherwise PERSONA says there isn't enough activity. **BOT** is assigned for 150+ swaps per active day or near-instant round trips.
- The **verdict** uses realised PnL, win rate, the number of closed positions and low-liquidity exposure. It never says a wallet guarantees profits.

## How token personalities are calculated

`src/lib/analysis/token-personality.ts` scores each personality from observed data, including age, holder growth over 7 days, top-10 share, holder count, 24h and 6h price moves, volume relative to liquidity, liquidity relative to market cap, buy vs sell counts, and large-trade flow. Risk is a points system. For example, active mint authority adds 3, active freeze authority adds 3, a honeypot flag adds 6, liquidity under $10K adds 4, and top-10 holding over 60% adds 3. The total maps to LOWER, MODERATE, HIGH or EXTREME. When security fields are missing, PERSONA says risk may be understated and never reports "lower risk" on missing data.

## How buying likelihood is estimated

`src/lib/analysis/likelihood-core.ts` (pure, unit tested) and `likelihood.ts`:

1. **Features.** Each token is described by market cap (log), age since launch (log hours), liquidity (log), launch platform and memecoin vs established. For the wallet's past buys, market cap and age are measured **at the moment it bought**.
2. **Buy profile.** This is the wallet's distribution of those features over its real buys in the last 90 days.
3. **Match score (0-100).** This is a weighted similarity: market cap 30%, age 25%, liquidity 20%, launch platform 15%, token type 10%. Numeric features use a Gaussian similarity around the wallet's median, scaled by its interquartile range. Categorical features use the share of past buys with the same value. Missing features are dropped and the weights renormalised. Nothing is guessed.
4. **Back-test per wallet.** Each past buy is scored against a profile built *without it* (leave-one-out). About 45 current Solana tokens from CoinGecko trending and new pools that the wallet did **not** buy are also scored. The AUC shows how well the score separates buys from skips for this specific wallet.
5. **Buy likelihood (%).** This is a Platt (logistic) calibration of the match score, fitted on that back-test with equal class weights. It is monotonic in the score and reads as: "compared with a typical token trading on Solana right now, how likely is this wallet to pick this one".
6. **Honesty gates.**
   - The percentage is shown only with 8+ measured buys, 15+ comparison tokens and an AUC of at least 0.65. Otherwise PERSONA shows only the verdict and the match score, and says why.
   - With fewer than 5 measured buys, or missing token data, the answer is **NOT ENOUGH INFORMATION**.
   - Wallets inactive for over 30 days are downgraded one level.
   - If the wallet already traded the token, that observed fact is shown first.

It estimates behavioural similarity. It does not know what a wallet owner is thinking.

## Alerts and monitoring frequency

- Press **WATCH THIS WALLET** or **WATCH THIS TOKEN** on any report. Watchlists, settings and notification history are stored per browser (anonymous device ID) in Upstash Redis or a local JSON file.
- **Wallet alerts:** new token bought, big buy or sell (at least $1K and at least 3× its usual size), a burst of 3+ buys within an hour, accumulation (3+ buys of one token in 24h), sold at least 50% of a position (from balance snapshots), and changes in personality, win rate or trading pace.
- **Token alerts:** price move (12%+, important at 25%+), liquidity drop of 25%+, 24h volume doubling, 1h selling pressure (sells at least 2× buys and 30+ sells), a buying surge, a 10+ point change in top-10 share, large-holder moves, and changes in risk rating or personality.
- **No spam:** every event has a dedupe key, baselines reset only when an alert fires or after 24h, there are at most 8 alerts per watch per check, and "Important only" is the default.
- **Frequency:** checks run every **5 minutes while PERSONA is open** in a tab, plus whenever `/api/cron/check` runs. The UI says this plainly. Alerts are periodic, not real-time, and PERSONA does not pretend otherwise.
- **Delivery:** in-app inbox, unread badge, toasts, and browser notifications (service worker; true push when VAPID keys and a background job are configured).

## Known limitations

- The wallet history window is 90 days. Very active wallets are capped at about 900 swaps per 30-day period, and the report says so.
- Liquidity for *past* buys uses each token's *current* liquidity as a proxy.
- "Launch time" is the token's earliest known pool. For launchpad tokens, buys before migration count as early entries.
- Top-holder share can include liquidity pool and exchange accounts.
- The buy-likelihood comparison set is a snapshot of tokens trading now, not a full historical replay.
- Alerts depend on periodic checks. Without a scheduler they only run while a PERSONA tab is open. On Vercel without Upstash, storage is temporary.
- PnL comes from CoinGecko's wallet PnL endpoint (all networks requested: `solana`).

## What's next

Each idea builds on data PERSONA already pulls from CoinGecko and Solana.

- **Crowd Persona: "Who's in this token?"** Profile a token's top holders and recent big buyers, and show the crowd's make-up in one line (for example "62% Flippers, 18% Snipers, 9% Diamond Hands"). A token held by fast money behaves very differently from one held by patient holders.
- **Wallet Wrapped.** A swipeable, shareable story for any wallet, built from its real trades: its personality, best and worst trade, the token it couldn't stop trading, its busiest day and how its style changed.
- **Exit Radar.** For tokens you watch, alert when the type of wallet that usually leaves first starts selling (for example "Early snipers in $TOKEN are taking profit").
- **Shadow a wallet.** Follow a wallet "with $100" starting today and track what mirroring its trades would have returned from that point on. Forward-looking only, so nothing is back-filled or invented.
- **Morning brief.** Three plain sentences each morning on what the wallets you follow did overnight, delivered to the inbox or as a push notification.

## Deployment

**Vercel (recommended):**

1. Push the repo to GitHub and import it in Vercel.
2. Add `COINGECKO_API_KEY` (plus optional Upstash, VAPID and `CRON_SECRET` values) as environment variables.
3. Deploy. `vercel.json` registers a daily background check (`/api/cron/check`). On a paid plan you can increase it to every 15 minutes. Any external scheduler also works:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://your-app.vercel.app/api/cron/check
```

**Any Node host:** `npm run build && npm start` (set the same env vars).

## Project structure

```
src/
  app/                 pages (/, /wallet, /token, /match, /compare, /alerts) and API routes
  components/          UI, reports, share cards, providers (wallet adapter, alerts)
  lib/coingecko/       API client (cache, throttle, retry) + typed onchain endpoints
  lib/analysis/        wallet, token, personality, likelihood engine, comparison
  lib/alerts/          watch checks, dedupe, settings, web push
tests/                 engine unit tests (Vitest)
```

## Disclaimer

PERSONA shows observed onchain data, calculated metrics and behavioural estimates. It is not financial advice. No token is "safe", and no wallet is guaranteed to buy a token or make money.

On-chain data provided by [GeckoTerminal](https://www.geckoterminal.com) · Powered by [CoinGecko API](https://www.coingecko.com/en/api/)
