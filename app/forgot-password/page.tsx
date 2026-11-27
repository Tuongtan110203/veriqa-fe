import type { Metadata } from "next";
import { Suspense } from "react";
import { ForgotView } from "@/components/auth/forgot-view";

export const metadata: Metadata = { title: "Forgot password" };

export default function Page() {
  return (
    <Suspense>
      <ForgotView />
    </Suspense>
  );
}
