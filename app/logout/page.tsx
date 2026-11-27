import type { Metadata } from "next";
import { Suspense } from "react";
import { LogoutView } from "@/components/auth/logout-view";

export const metadata: Metadata = { title: "Signed out" };

export default function Page() {
  return (
    <Suspense>
      <LogoutView />
    </Suspense>
  );
}
