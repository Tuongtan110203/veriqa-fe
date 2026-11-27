import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetView } from "@/components/auth/reset-view";

export const metadata: Metadata = { title: "Reset password" };

export default function Page() {
  return (
    <Suspense>
      <ResetView />
    </Suspense>
  );
}
