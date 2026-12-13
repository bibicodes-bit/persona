import { Suspense } from "react";
import MatchPage from "@/components/MatchPage";
export const metadata = { title: "Will this wallet buy?" };
export default function Page() {
  return (
    <Suspense>
      <MatchPage />
    </Suspense>
  );
}
