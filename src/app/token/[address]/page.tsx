import type { Metadata } from "next";
import TokenReport from "@/components/reports/TokenReport";

export async function generateMetadata({ params }: { params: Promise<{ address: string }> }): Promise<Metadata> {
  const { address } = await params;
  const img = `/api/og?type=token&address=${address}`;
  return {
    title: `Token ${address.slice(0, 4)}...${address.slice(-4)}`,
    description: "Token personality and risk assessment.",
    openGraph: { images: [img] },
    twitter: { card: "summary_large_image", images: [img] },
  };
}

export default async function Page({ params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  return <TokenReport address={address} />;
}
