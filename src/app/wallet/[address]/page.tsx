import type { Metadata } from "next";
import WalletReport from "@/components/reports/WalletReport";

export async function generateMetadata({ params }: { params: Promise<{ address: string }> }): Promise<Metadata> {
  const { address } = await params;
  const img = `/api/og?type=wallet&address=${address}`;
  return {
    title: `Wallet ${address.slice(0, 4)}...${address.slice(-4)}`,
    description: "Trading personality and follow-worthiness for this Solana wallet.",
    openGraph: { images: [img] },
    twitter: { card: "summary_large_image", images: [img] },
  };
}

export default async function Page({ params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  return <WalletReport address={address} />;
}
