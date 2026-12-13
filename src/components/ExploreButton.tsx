"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

/** EXPLORE PERSONA: shows the feature intro the first time, then goes straight to the dashboard. */
export default function ExploreButton() {
  const router = useRouter();
  return (
    <Link
      href="/intro"
      onClick={(e) => {
        if (localStorage.getItem("persona:introSeen") === "1") {
          e.preventDefault();
          router.push("/home");
        }
      }}
      className="group h-14 px-8 rounded-full bg-accent text-on-accent font-semibold tracking-wide text-[15px] inline-flex items-center gap-2.5 hover:bg-accent-deep transition shadow-[0_10px_40px_-10px_rgba(200,255,46,0.55)]"
    >
      EXPLORE PERSONA
      <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
    </Link>
  );
}
