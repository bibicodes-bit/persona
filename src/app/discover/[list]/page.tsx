import { notFound } from "next/navigation";
import type { Metadata } from "next";
import DiscoverList from "@/components/pages/DiscoverList";
import { LISTS, isListKind } from "@/lib/discover-lists";

export async function generateMetadata({ params }: { params: Promise<{ list: string }> }): Promise<Metadata> {
  const { list } = await params;
  return { title: isListKind(list) ? LISTS[list].title : "Discover" };
}

export default async function Page({ params }: { params: Promise<{ list: string }> }) {
  const { list } = await params;
  if (!isListKind(list)) notFound();
  return <DiscoverList kind={list} />;
}
