import type { Metadata } from "next";
import { Suspense } from "react";
import { OnboardingView } from "@/components/auth/onboarding-view";

export const metadata: Metadata = { title: "Name your workspace" };

export default function Page() {
  return (
    <Suspense>
      <OnboardingView />
    </Suspense>
  );
}
