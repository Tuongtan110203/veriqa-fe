"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <p className="tabular text-6xl font-semibold tracking-[-0.04em] text-primary">404</p>
      <h1 className="mt-5 text-xl font-semibold tracking-[-0.01em]">{t("Page not found")}</h1>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
        {t("The link may be old, or the item was deleted. You may also not have access to its workspace.")}
      </p>
      <Button asChild className="mt-6">
        <Link href="/dashboard">{t("Back to overview")}</Link>
      </Button>
    </div>
  );
}
