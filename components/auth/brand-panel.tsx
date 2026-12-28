import * as React from "react";
import { BRANDS } from "@/components/shared/brand-marks";
import { t } from "@/lib/i18n";
import { ToolStage } from "./tool-stage";

/** The right half of the sign-in and sign-up pages: what Veriqa does and the tools it works with. */
export function BrandPanel() {
  return (
    <aside className="sticky top-3 m-3 ml-0 hidden h-[calc(100dvh-1.5rem)] self-start overflow-hidden rounded-[20px] bg-[#d3e5ff] dark:bg-[#030a3d] lg:block">
      <ToolStage>
        <div className="px-9 pt-9 xl:px-12 xl:pt-11">
          <h2 className="anim-fade-up text-balance text-[1.75rem] font-semibold leading-[1.12] tracking-[-0.035em] xl:text-[2.25rem] 2xl:text-[2.75rem] [@media(max-height:760px)]:text-[1.875rem]">
            {t("Every test,")} {t("from requirement to release")}
          </h2>
          <p className="anim-fade-up mt-3 text-[0.9375rem] leading-6 text-foreground/70 [animation-delay:80ms]">{t("Works with the tools your team already uses.")}</p>
          <ul aria-label={t("Works with")} className="sr-only">
            {Object.values(BRANDS).map(({ name }) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </div>
      </ToolStage>
    </aside>
  );
}
