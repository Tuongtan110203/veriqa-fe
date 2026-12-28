"use client";

import Link from "next/link";
import { GraduationCap, MessagesSquare } from "lucide-react";
import { t } from "@/lib/i18n";

export default function AdminSupport() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
        <MessagesSquare className="size-6" />
      </span>
      <p className="text-[0.9375rem] font-semibold">{t("Choose a conversation")}</p>
      <p className="max-w-sm text-[0.8125rem] leading-5 text-muted-foreground">
        {t("Pick one on the left to read it and answer. While you are in a chat the AI stays quiet; hand it back when you are done.")}
      </p>
      <Link href="/admin/knowledge" className="mt-1 inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-primary hover:underline">
        <GraduationCap className="size-4" /> {t("See what the assistant was taught")}
      </Link>
    </div>
  );
}
