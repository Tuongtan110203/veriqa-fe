import type { Metadata } from "next";
import { Suspense } from "react";
import { BugsView } from "@/components/bugs/bugs-view";

export const metadata: Metadata = { title: "Bugs" };

export default function Page() {
  return (
    <Suspense>
      <BugsView />
    </Suspense>
  );
}
