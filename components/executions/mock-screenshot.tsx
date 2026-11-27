import { cn } from "@/lib/utils";

/** Pure-CSS mock of an app screen captured by Playwright (no images needed). */
export function MockScreenshot({ variant = "spinner", className }: { variant?: "spinner" | "receipt" | "error" | "checkout"; className?: string }) {
  return (
    <div className={cn("relative aspect-[9/16] w-full overflow-hidden rounded-md border border-border-strong bg-[#f5f6f8] text-[#111] select-none", className)}>
      <div className="flex h-[6%] items-center justify-between bg-[#0b5cff] px-[6%] text-[clamp(6px,1.6cqw,10px)] text-white" style={{ containerType: "inline-size" }}>
        <span>9:41</span>
        <span className="font-semibold">VinaPay</span>
        <span>●●●</span>
      </div>
      <div className="space-y-[4%] p-[6%]">
        <div className="rounded-md bg-white p-[6%] shadow-sm">
          <div className="mb-[4%] h-[6px] w-1/3 rounded bg-[#d5d8de]" />
          <div className="text-[10px] font-semibold">{variant === "checkout" ? "ShopNow · Order #88213" : "Dien May Xanh – Q.7"}</div>
          <div className="mt-1 text-[16px] font-bold tracking-tight">{variant === "checkout" ? "1.100.000 ₫" : "12.490.000 ₫"}</div>
          <div className="mt-[6%] space-y-1.5">
            <div className="h-[5px] w-full rounded bg-[#eceef2]" />
            <div className="h-[5px] w-4/5 rounded bg-[#eceef2]" />
          </div>
        </div>
        {variant === "spinner" && (
          <div className="flex flex-col items-center gap-2 rounded-md bg-white py-[10%] shadow-sm">
            <div className="size-7 animate-spin rounded-full border-[3px] border-[#d5d8de] border-t-[#0b5cff]" />
            <div className="text-[9px] text-[#666]">Đang xác thực giao dịch…</div>
          </div>
        )}
        {variant === "error" && (
          <div className="rounded-md border border-[#f3c1c1] bg-[#fff4f4] p-[6%] text-[9px] text-[#b42318]">
            <div className="font-semibold">Không thể xử lý (500)</div>
            <div>RISK_RULE_NOT_FOUND</div>
          </div>
        )}
        {variant === "receipt" && (
          <div className="flex flex-col items-center gap-1 rounded-md bg-white py-[8%] shadow-sm">
            <div className="flex size-7 items-center justify-center rounded-full bg-[#12b76a] text-[12px] text-white">✓</div>
            <div className="text-[10px] font-semibold">Thanh toán thành công</div>
            <div className="font-mono text-[8px] text-[#666]">TXN-2611250942</div>
          </div>
        )}
        {variant === "checkout" && (
          <div className="space-y-1.5 rounded-md bg-white p-[6%] shadow-sm">
            {["SALE11 −100.000 ₫", "SHOPXINH −50.000 ₫"].map((v) => (
              <div key={v} className="rounded border border-dashed border-[#ff6a3d] px-1.5 py-1 text-[8px] text-[#ff6a3d]">{v}</div>
            ))}
          </div>
        )}
        <div className="absolute inset-x-[6%] bottom-[5%] h-[7%] rounded-md bg-[#0b5cff] opacity-40" />
      </div>
      {variant === "spinner" && <div className="pointer-events-none absolute inset-[38%_10%_auto_10%] h-[18%] rounded-md ring-2 ring-[#e5534b] ring-offset-0" />}
    </div>
  );
}
