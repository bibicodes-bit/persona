import bs58 from "bs58";

/** Well-known Solana token addresses. */
export const WSOL = "So11111111111111111111111111111111111111112";
export const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const USDT = "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB";

/** Tokens treated as "money" in a swap: spending these means buying the other side. */
export const QUOTE_TOKENS = new Set<string>([
  WSOL,
  USDC,
  USDT,
  "USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB", // USD1
  "2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo", // PYUSD
  "mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So", // mSOL
  "J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn", // JitoSOL
  "jupSoLaHXQiZZTSfEWMTRRgpnyFm8f6sZdosWBjx93v", // JupSOL
  "bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1", // bSOL
]);

/** Established, non-memecoin assets. Trades in these are not counted as memecoin activity. */
export const MAJOR_TOKENS = new Set<string>([
  ...QUOTE_TOKENS,
  "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", // JUP
  "27G8MtK7VtTcCHkpASjSDdkWWYfoqT6ggEuKidVJidD4", // JLP
  "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R", // RAY
  "jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL", // JTO
  "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3", // PYTH
  "3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh", // WBTC
  "cbbtcf3aa214zXHbiAZQwf4122FBYbraNdFqgw4iMij", // cbBTC
  "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs", // WETH
  "orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE", // ORCA
  "hntyVP6YFm1Hg25TN9WGLqM12b8TQmcknKrdu1oxWux", // HNT
  "rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof", // RENDER
]);

export function isValidSolanaAddress(input: string): boolean {
  const s = input.trim();
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s)) return false;
  try {
    return bs58.decode(s).length === 32;
  } catch {
    return false;
  }
}

/** Pull a Solana address out of pasted text or a URL (e.g. solscan / dexscreener / pump.fun links). */
export function extractAddress(input: string): string | null {
  const s = input.trim();
  if (isValidSolanaAddress(s)) return s;
  const candidates = s.match(/[1-9A-HJ-NP-Za-km-z]{32,44}/g) ?? [];
  for (const c of candidates) if (isValidSolanaAddress(c)) return c;
  return null;
}

export const shortAddr = (a: string, n = 4) => (a.length > 2 * n + 3 ? `${a.slice(0, n)}...${a.slice(-n)}` : a);

/** Heuristic launchpad detection from vanity mint suffixes (pump.fun mints end in "pump", letsbonk in "bonk"). */
export function launchpadFromAddress(addr: string): string | null {
  if (addr.endsWith("pump")) return "pump.fun";
  if (addr.endsWith("bonk")) return "letsbonk.fun";
  if (addr.endsWith("moon")) return "moonshot";
  if (addr.endsWith("bags")) return "bags";
  return null;
}

export const solscanTx = (sig: string) => `https://solscan.io/tx/${sig}`;
export const solscanAccount = (a: string) => `https://solscan.io/account/${a}`;
