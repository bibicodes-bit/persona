import { Suspense } from "react";
import AlertsPage from "@/components/AlertsPage";
export const metadata = { title: "Watchlist" };
export default function Page() {
  return (
    <Suspense>
      <AlertsPage />
    </Suspense>
  );
}
