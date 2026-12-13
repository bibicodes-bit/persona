import { Suspense } from "react";
import ActivityPage from "@/components/pages/ActivityPage";
export const metadata = { title: "Activity" };
export default function Page() {
  return (
    <Suspense>
      <ActivityPage />
    </Suspense>
  );
}
