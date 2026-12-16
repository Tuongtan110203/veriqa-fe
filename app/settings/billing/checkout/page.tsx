import type { Metadata } from "next";
import { Suspense } from "react";
import { BillingCheckout } from "@/components/settings/billing-checkout";

export const metadata: Metadata = { title: "Checkout" };

export default function Page() {
  return (
    <Suspense>
      <BillingCheckout />
    </Suspense>
  );
}
