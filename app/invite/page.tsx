import type { Metadata } from "next";
import { Suspense } from "react";
import { InviteView } from "@/components/auth/invite-view";

export const metadata: Metadata = { title: "Accept invitation" };

export default function Page() {
  return (
    <Suspense>
      <InviteView />
    </Suspense>
  );
}
