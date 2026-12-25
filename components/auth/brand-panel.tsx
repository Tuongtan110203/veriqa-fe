"use client";
import * as React from "react";
import { ProductWindow } from "@/components/landing/product-window";
import { BRANDS } from "@/components/shared/brand-marks";
import { t, usePreferences } from "@/lib/i18n";

const TOOLS = [BRANDS.playwright, BRANDS.github, BRANDS.slack, BRANDS.notion, BRANDS.jira, BRANDS.mcp];

/** The right half of the sign-in and sign-up pages: what Veriqa does, over a picture of the product that runs off the corner. */
export function BrandPanel() {
  const { locale } = usePreferences();
  return (
    <aside className="relative sticky top-3 m-3 ml-0 hidden h-[calc(100dvh-1.5rem)] flex-col self-start overflow-hidden rounded-2xl bg-[#1b1a3a] pl-10 pt-12 text-white lg:flex xl:pl-14 [@media(min-height:860px)]:pt-16">
      <h2 className="anim-fade-up max-w-[22ch] text-balance pr-10 text-[30px] font-bold leading-[1.18] tracking-[-0.025em] xl:text-[38px]">
        {t("AI test management")} {t("from requirement to release")}
      </h2>
      <p className="anim-fade-up mt-4 max-w-[52ch] pr-10 text-[15px] leading-7 text-indigo-100/80 [@media(max-height:700px)]:hidden" style={{ animationDelay: "60ms" }}>
        {t("Manual runs and CI results land in one place — generate test cases, track every failure and let AI explain why.")}
      </p>
      <ul aria-label={t("Works with")} className="anim-fade-up mt-6 flex flex-wrap gap-x-5 gap-y-2 pr-10 text-[13px] font-medium text-indigo-100/90" style={{ animationDelay: "120ms" }}>
        {TOOLS.map(({ name, Mark }) => (
          <li key={name} className="dark flex items-center gap-2">
            <Mark className="size-4" /> {name}
          </li>
        ))}
      </ul>
      <div className="anim-fade-up mt-10 min-h-0 flex-1 [animation-delay:180ms]">
        <ProductWindow scene={1} locale={locale} className="h-[620px] w-[820px] rounded-r-none border-0 shadow-[0_32px_80px_-16px_rgb(0_0_0/0.5)]" />
      </div>
    </aside>
  );
}
