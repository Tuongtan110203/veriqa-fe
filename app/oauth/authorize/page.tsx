import type { Metadata } from "next";
import { Suspense } from "react";
import { ConsentView } from "@/components/oauth/consent-view";

export const metadata: Metadata = { title: "Connect an application" };

export default function Page() {
  return (
    <Suspense>
      <ConsentView />
    </Suspense>
  );
}
