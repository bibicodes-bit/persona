import { Suspense } from "react";
import ComparePage from "@/components/ComparePage";
export const metadata = { title: "Compare wallets" };
export default function Page() {
  return (
    <Suspense>
      <ComparePage />
    </Suspense>
  );
}
